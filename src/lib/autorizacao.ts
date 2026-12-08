/**
 * Autorização — o coração do sistema.
 *
 * Regra 2: nenhuma decisão de acesso depende do que o navegador manda.
 * Regra 3: isolamento por cliente é o requisito número um.
 *
 * Toda consulta ao banco que toque cliente, caso, andamento ou documento passa
 * por um dos filtros abaixo. O filtro é construído a partir da sessão do
 * servidor e nunca a partir de um `id` recebido do cliente. Critérios extras
 * vindos da interface (busca, paginação, "abrir o caso X") entram sob `AND`
 * junto da restrição da sessão — por construção eles só conseguem ESTREITAR o
 * resultado, nunca ampliá-lo.
 */

import type { Prisma } from '@prisma/client'
import { PerfilUsuario } from '@prisma/client'

/** Lançada quando o pedido não pode ser atendido para esta sessão. */
export class SemAutorizacao extends Error {
  constructor(motivo: string) {
    super(motivo)
    this.name = 'SemAutorizacao'
  }
}

/**
 * O recorte da sessão que a autorização usa. Montado no servidor a partir do
 * cookie de sessão e do banco — nunca de query string, corpo ou cabeçalho.
 */
export type SessaoServidor = {
  usuarioId: string
  perfil: PerfilUsuario
  /** Preenchido apenas no perfil CLIENTE. */
  clienteId: string | null
  /**
   * Contrato assinado (Anexo I, 1.d). Desde 08/12/2026 é só informação: o
   * escritório liberou a consulta do andamento antes da assinatura.
   */
  contratoAssinado: boolean
}

/** Operador e administrador são a equipe do escritório. */
export function ehEquipe(sessao: SessaoServidor): boolean {
  return (
    sessao.perfil === PerfilUsuario.OPERADOR ||
    sessao.perfil === PerfilUsuario.ADMINISTRADOR
  )
}

/**
 * Devolve o id do cliente que esta sessão pode enxergar, ou lança.
 * O isolamento por cliente (regra 3) é aplicado aqui, em um lugar só.
 */
function clienteDaSessao(sessao: SessaoServidor): string {
  if (sessao.perfil !== PerfilUsuario.CLIENTE) {
    throw new SemAutorizacao('Perfil sem vínculo com cliente.')
  }
  if (sessao.clienteId === null || sessao.clienteId === '') {
    throw new SemAutorizacao('Sessão de cliente sem cliente vinculado.')
  }
  // `contratoAssinado` deixou de decidir acesso em 08/12/2026 (decisão do
  // escritório): o cliente consulta o andamento antes de assinar. O isolamento
  // (só os próprios casos) continua exatamente igual.
  return sessao.clienteId
}

/**
 * Os casos que o cliente da sessão enxerga: os DELE e — desde 24/09/2026 —
 * os que estão ligados a ele como EMPRESA (`Caso.empresaVinculadaId`), que é
 * o "mesmo acesso do cliente normal, vinculado a vários processos" que o
 * escritório pediu. Só casos e andamentos; documento continua só do dono
 * (`filtroDeDocumentos`): contrato e procuração são do cliente final.
 */
function casosDoCliente(clienteId: string): Prisma.CasoWhereInput {
  return { OR: [{ clienteId }, { empresaVinculadaId: clienteId }] }
}

function combinar<F extends object>(restricao: F, extra: F | undefined): F {
  return (extra === undefined ? { AND: [restricao] } : { AND: [restricao, extra] }) as F
}

// ---------------------------------------------------------------------------
// Filtros
// ---------------------------------------------------------------------------

export function filtroDeClientes(
  sessao: SessaoServidor,
  extra?: Prisma.ClienteWhereInput,
): Prisma.ClienteWhereInput {
  const restricao: Prisma.ClienteWhereInput = ehEquipe(sessao)
    ? {}
    : { id: clienteDaSessao(sessao) }
  return combinar(restricao, extra)
}

export function filtroDeCasos(
  sessao: SessaoServidor,
  extra?: Prisma.CasoWhereInput,
): Prisma.CasoWhereInput {
  const restricao: Prisma.CasoWhereInput = ehEquipe(sessao)
    ? {}
    : casosDoCliente(clienteDaSessao(sessao))
  return combinar(restricao, extra)
}

export function filtroDeAndamentos(
  sessao: SessaoServidor,
  extra?: Prisma.AndamentoWhereInput,
): Prisma.AndamentoWhereInput {
  const restricao: Prisma.AndamentoWhereInput = ehEquipe(sessao)
    ? {}
    : { caso: casosDoCliente(clienteDaSessao(sessao)) }
  return combinar(restricao, extra)
}

export function filtroDeDocumentos(
  sessao: SessaoServidor,
  extra?: Prisma.DocumentoWhereInput,
): Prisma.DocumentoWhereInput {
  const restricao: Prisma.DocumentoWhereInput = ehEquipe(sessao)
    ? {}
    : { clienteId: clienteDaSessao(sessao) }
  return combinar(restricao, extra)
}

// ---------------------------------------------------------------------------
// Exigências de perfil
// ---------------------------------------------------------------------------

export function exigirEquipe(sessao: SessaoServidor): void {
  if (!ehEquipe(sessao)) {
    throw new SemAutorizacao('Esta área é restrita à equipe do escritório.')
  }
}

export function exigirAdministrador(sessao: SessaoServidor): void {
  if (sessao.perfil !== PerfilUsuario.ADMINISTRADOR) {
    throw new SemAutorizacao(
      'Somente o administrador pode gerir usuários e credenciais da API.',
    )
  }
}
