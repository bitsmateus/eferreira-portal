/**
 * As duas situações que aparecem em várias telas, desenhadas em um lugar só —
 * com os mesmos rótulos do protótipo aprovado.
 */

import { SituacaoCaso, SituacaoCliente } from '@prisma/client'

import { Etiqueta } from '@/componentes/etiqueta'
import { ROTULO_DA_SITUACAO } from '@/lib/situacao-do-caso'

/**
 * Acesso do cliente (Anexo I, 1.d).
 *
 * "Sem e-mail" vem antes de tudo, e em vermelho: o código de entrada do
 * cliente vai por e-mail, então cadastro sem e-mail nunca vira consulta.
 * O protótipo mostra isso na lista, não escondido em uma aba.
 */
export function EtiquetaDeAcesso({
  acessoLiberado,
  temEmail,
}: {
  acessoLiberado: boolean
  temEmail: boolean
}) {
  // `acessoLiberado` aqui é "contrato assinado". Desde 08/12/2026 o contrato
  // não abre nem fecha o portal (decisão do escritório): quem tem e-mail e
  // está ativo consulta o andamento. A etiqueta só informa o contrato.
  if (!temEmail) return <Etiqueta tom="erro">Sem e-mail</Etiqueta>
  if (acessoLiberado) return <Etiqueta tom="ok">Contrato assinado</Etiqueta>
  return <Etiqueta tom="neutra">Contrato pendente</Etiqueta>
}

/**
 * Cliente inativo (item 4 da lista de melhorias). Ativo não mostra nada — é o
 * estado comum, e uma etiqueta em toda linha de toda lista seria ruído.
 */
export function EtiquetaDeSituacaoDoCliente({ situacao }: { situacao: SituacaoCliente }) {
  if (situacao === SituacaoCliente.INATIVO) {
    return <Etiqueta tom="neutra">Inativo</Etiqueta>
  }
  return null
}

export function EtiquetaDeSituacaoDoCaso({ situacao }: { situacao: SituacaoCaso }) {
  return situacao === SituacaoCaso.EM_ANDAMENTO ? (
    <Etiqueta tom="info">Em andamento</Etiqueta>
  ) : (
    <Etiqueta tom="neutra">Arquivado</Etiqueta>
  )
}

export { ROTULO_DA_SITUACAO }
