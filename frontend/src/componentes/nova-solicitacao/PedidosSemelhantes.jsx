import { Info } from 'lucide-react'
import { StatusBadge } from '../StatusBadge'

const TEMPO_ABERTO = {
  ate_7_dias: 'aberto há até 7 dias',
  ate_30_dias: 'aberto há até 30 dias',
  mais_de_30_dias: 'aberto há mais de 30 dias',
}

export default function PedidosSemelhantes({ semelhantes, consultando }) {
  return (
    <>
      {semelhantes.length > 0 && (
        <div className="alerta alerta--info duplicidade" role="status">
          <Info aria-hidden="true" />
          <div>
            <strong>Pode já existir um pedido para este local</strong>
            <p>
              Se foi você quem registrou, acompanhe pelo protocolo que recebeu. Se o
              problema voltou ou é outro, envie normalmente.
            </p>
            <ul>
              {semelhantes.map((item, indice) => (
                <li key={`${item.tipo}-${indice}`}>
                  <strong>{item.tipoTitulo ?? 'Pedido existente'}</strong>
                  <StatusBadge status={item.status} />
                  <span>
                    {Number.isFinite(item.distanciaMetros)
                      ? `A cerca de ${item.distanciaMetros} m`
                      : 'Mesmo endereço ou número próximo'}
                    {TEMPO_ABERTO[item.abertoHa] && `, ${TEMPO_ABERTO[item.abertoHa]}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {consultando && semelhantes.length === 0 && (
        <p className="campo__ajuda" role="status">
          Verificando pedidos parecidos…
        </p>
      )}
    </>
  )
}
