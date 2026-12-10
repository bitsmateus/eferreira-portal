'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

import { EtiquetaDeAcesso } from '@/componentes/situacoes'
import { registrarAssinaturaDoContrato } from '@/app/painel/clientes/acoes'

function Botao({
  children,
  variante = 'principal',
}: {
  children: React.ReactNode
  variante?: 'principal' | 'fantasma'
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className={
        variante === 'principal'
          ? 'botao botao-pequeno'
          : 'botao botao-fantasma botao-pequeno'
      }
    >
      {children}
    </button>
  )
}

/**
 * O acesso do cliente ao portal, na ficha do cliente.
 *
 * Até 10/12/2026 era aqui que se registrava a assinatura do contrato para
 * ABRIR o portal (Anexo I, 1.d). O escritório retirou essa condição: "optamos
 * por retirar a condição de Contrato Assinado pelo Portal, para liberar o
 * acesso ao andamento processual". Agora entra todo cliente ATIVO com e-mail,
 * e quem fecha a porta é "Desativar cliente".
 *
 * A data da assinatura continua aqui, só como registro: a assinatura
 * eletrônica a preenche sozinha, e o contrato assinado em papel é informado à
 * mão.
 */
export function AcessoDoCliente({
  clienteId,
  temEmail,
  ativo,
  assinadoEmIso,
  assinadoEmFormatado,
  hojeIso,
}: {
  clienteId: string
  temEmail: boolean
  /** Cliente desativado não recebe código. */
  ativo: boolean
  /** null = nenhuma data de assinatura registrada (não impede o acesso). */
  assinadoEmIso: string | null
  assinadoEmFormatado: string | null
  /** Hoje em São Paulo (regra 11), calculado no servidor. */
  hojeIso: string
}) {
  const [estadoDoRegistro, registrar] = useActionState(
    registrarAssinaturaDoContrato.bind(null, clienteId),
    undefined,
  )

  const liberado = ativo && temEmail
  const erro = estadoDoRegistro?.erro

  return (
    <div className="cartao mb-4">
      <div className="cartao-cabecalho">
        <h2>Acesso do cliente</h2>
      </div>

      <div className="cartao-corpo">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <EtiquetaDeAcesso acessoLiberado={liberado} temEmail={temEmail} />
        </div>

        {erro !== undefined && (
          <div className="aviso aviso-erro mb-3" role="alert">
            <span aria-hidden="true">▲</span>
            <div>{erro}</div>
          </div>
        )}

        {!temEmail ? (
          <p className="dica dica-erro mb-3">
            Sem e-mail no cadastro não há para onde mandar o código. Preencha o
            e-mail para o cliente conseguir entrar.
          </p>
        ) : !ativo ? (
          <p className="mb-3 text-[12px] leading-relaxed text-texto-2">
            Cliente desativado: não recebe código e não entra no portal. Reative o
            cliente para liberar de novo.
          </p>
        ) : (
          <p className="mb-3 text-[12px] leading-relaxed text-texto-2">
            O cliente entra em <span className="mono">/consultar</span> com o CPF
            ou CNPJ e um código enviado ao e-mail do cadastro. Ele vê apenas os
            próprios casos. Para fechar o acesso, desative o cliente.
          </p>
        )}

        <div className="border-t border-prata-100 pt-3">
          <p className="mb-2 text-[12px] text-texto-2">
            {assinadoEmFormatado !== null ? (
              <>
                Contrato assinado em{' '}
                <span className="mono">{assinadoEmFormatado}</span>.
              </>
            ) : (
              'Nenhuma assinatura de contrato registrada.'
            )}{' '}
            É só registro: não libera nem bloqueia o portal.
          </p>

          <form action={registrar} className="flex flex-wrap items-end gap-2">
            <div className="min-w-[160px]">
              <label className="campo-rotulo" htmlFor="assinadoEm">
                Data da assinatura do contrato
              </label>
              <input
                id="assinadoEm"
                name="assinadoEm"
                type="date"
                max={hojeIso}
                required
                defaultValue={assinadoEmIso ?? hojeIso}
                className="campo-entrada mono"
              />
            </div>
            <Botao variante="fantasma">
              {assinadoEmIso === null ? 'Registrar data' : 'Salvar data'}
            </Botao>
          </form>
        </div>
      </div>
    </div>
  )
}
