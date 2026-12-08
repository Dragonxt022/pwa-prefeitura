import { useSearchParams } from 'react-router-dom'
import ErrorState from '../componentes/ErrorState'
import { SkeletonBloco } from '../componentes/Loading'
import ConfirmacaoProtocolo from '../componentes/nova-solicitacao/ConfirmacaoProtocolo'
import FormularioSolicitacao from '../componentes/nova-solicitacao/FormularioSolicitacao'
import PedidoPendente from '../componentes/nova-solicitacao/PedidoPendente'
import { useNovaSolicitacao } from '../hooks/useNovaSolicitacao'

export default function NovaSolicitacao() {
  const [params] = useSearchParams()
  const tipoDaUrl = params.get('tipo') ?? ''
  const solicitacao = useNovaSolicitacao({ tipoInicial: tipoDaUrl })

  if (solicitacao.protocolo) {
    return (
      <ConfirmacaoProtocolo
        protocolo={solicitacao.protocolo}
        cidadao={solicitacao.cidadao}
        copiado={solicitacao.copiado}
        codigoCopiado={solicitacao.codigoCopiado}
        aoCopiar={solicitacao.copiarProtocolo}
        aoCopiarCodigo={solicitacao.copiarCodigo}
        aoNovaSolicitacao={solicitacao.novaSolicitacao}
        avisoFila={solicitacao.avisoFila}
      />
    )
  }

  if (solicitacao.pendente) {
    return (
      <PedidoPendente
        pendente={solicitacao.pendente}
        servicoSelecionado={solicitacao.servicoSelecionado}
        aoNovaSolicitacao={solicitacao.novaSolicitacao}
      />
    )
  }

  return (
    <div className="pagina pagina--estreita">
      {solicitacao.erroServicos ? (
        <ErrorState erro={solicitacao.erroServicos} aoTentarNovamente={solicitacao.recarregar} />
      ) : solicitacao.carregando ? (
        <SkeletonBloco linhas={5} />
      ) : (
        <FormularioSolicitacao solicitacao={solicitacao} tipoInicial={tipoDaUrl} />
      )}
    </div>
  )
}
