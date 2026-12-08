import { ArrowRight, Check, Clock3, Copy, KeyRound, Plus, Printer, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AvisoNotificacoes from '../AvisoNotificacoes'
import { IlustracaoSucesso } from '../Ilustracoes'
import { infoPrazo } from '../../utils/prazos'

export default function ConfirmacaoProtocolo({
  protocolo,
  cidadao,
  copiado,
  codigoCopiado,
  aoCopiar,
  aoCopiarCodigo,
  aoNovaSolicitacao,
  avisoFila = '',
}) {
  const prazo = infoPrazo(protocolo)

  return (
    <div className="pagina pagina--estreita">
      <div className="cartao cartao--confirmacao">
        <IlustracaoSucesso className="confirmacao__arte" />
        <h1>Pedido enviado!</h1>
        <p>
          <strong>{protocolo.tipoTitulo}</strong> — {protocolo.endereco}
        </p>
        {prazo && <p className="texto-suave">A prefeitura deve resolver até {prazo.data}.</p>}

        <p className="protocolo-caixa__rotulo">Número do pedido</p>
        <div className="protocolo-caixa">
          <code>{protocolo.protocolo}</code>
          <button
            type="button"
            className="botao botao--secundario botao--icone"
            onClick={aoCopiar}
            aria-label={copiado ? 'Número copiado' : 'Copiar número do pedido'}
            title={copiado ? 'Número copiado' : 'Copiar número do pedido'}
          >
            {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          </button>
        </div>
        <span className="protocolo-caixa__status" role="status">
          {copiado ? 'Copiado' : ''}
        </span>

        {avisoFila && (
          <p className="alerta alerta--info" role="status">
            <Clock3 aria-hidden="true" />
            <span>{avisoFila}</span>
          </p>
        )}

        <div className="acoes acoes--empilhadas">
          <Link
            className="botao botao--primario botao--grande"
            to={`/acompanhar?protocolo=${protocolo.protocolo}`}
          >
            Ver andamento
            <ArrowRight aria-hidden="true" />
          </Link>
          <button type="button" className="botao botao--secundario" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            Salvar comprovante
          </button>
          <button type="button" className="botao botao--secundario" onClick={aoNovaSolicitacao}>
            <Plus aria-hidden="true" />
            Fazer outro pedido
          </button>
        </div>

        {protocolo.codigoAcesso && (
          <>
            <div className="protocolo-caixa protocolo-caixa--codigo">
              <span className="protocolo-caixa__texto">
                <span className="protocolo-caixa__rotulo">
                  <KeyRound aria-hidden="true" />
                  Código de acesso
                </span>
                <code>{protocolo.codigoAcesso}</code>
              </span>
              <button
                type="button"
                className="botao botao--secundario botao--icone"
                onClick={aoCopiarCodigo}
                aria-label={codigoCopiado ? 'Código copiado' : 'Copiar código de acesso'}
                title={codigoCopiado ? 'Código copiado' : 'Copiar código de acesso'}
              >
                {codigoCopiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              </button>
            </div>
            <span className="protocolo-caixa__status" role="status">
              {codigoCopiado ? 'Código copiado' : ''}
            </span>
            <p className="campo__ajuda">
              É a senha deste pedido. Guarde junto com o número: ela não pode ser recuperada se os
              dados deste celular forem apagados.
            </p>
          </>
        )}

        {!cidadao && (
          <Link className="link-botao" to="/perfil">
            <UserRound aria-hidden="true" />
            Criar uma conta para guardar seus pedidos
          </Link>
        )}
      </div>
      <AvisoNotificacoes />
    </div>
  )
}
