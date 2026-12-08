import { Clock3, LoaderCircle, MapPin, Phone, Send, UploadCloud, WifiOff } from 'lucide-react'
import { LIMITES, enderecoParaEnvio } from '../../utils/solicitacao'
import { alternarSugestao, sugestoesDoServico } from '../../utils/sugestoes'
import { visualServico } from '../../utils/visual'
import CampoFoto from './CampoFoto'
import PedidosSemelhantes from './PedidosSemelhantes'

export default function PassoEnvio({ solicitacao, servico, aoTrocar }) {
  const { formulario, erros, foto, online, enviando, cidadao, avisoFila } = solicitacao
  const { Icone, tom } = visualServico(servico ?? formulario.tipo)
  const sugestoes = sugestoesDoServico(formulario.tipo)

  return (
    <>
      <ul className="resumo-pedido" aria-label="Seu pedido até agora">
        <li>
          <span className={`resumo-pedido__icone tom-${tom}`}>
            <Icone aria-hidden="true" />
          </span>
          <strong>{servico?.titulo}</strong>
          <button
            type="button"
            className="link-botao"
            onClick={() => aoTrocar(1)}
            aria-label="Trocar o problema"
          >
            Trocar
          </button>
        </li>
        <li>
          <span className="resumo-pedido__icone tom-azul">
            <MapPin aria-hidden="true" />
          </span>
          <span>{enderecoParaEnvio(formulario)}</span>
          <button
            type="button"
            className="link-botao"
            onClick={() => aoTrocar(2)}
            aria-label="Trocar o local"
          >
            Trocar
          </button>
        </li>
      </ul>

      <div className={`campo${erros.descricao ? ' campo--erro' : ''}`}>
        <label htmlFor="descricao">
          O que está acontecendo? <span className="campo__opcional">(se quiser)</span>
        </label>
        {sugestoes.length > 0 && (
          <div className="sugestoes" role="group" aria-label="Frases prontas">
            {sugestoes.map((frase) => (
              <button
                key={frase}
                type="button"
                className="sugestao"
                aria-pressed={formulario.descricao.includes(frase)}
                onClick={() =>
                  solicitacao.alterar('descricao', alternarSugestao(formulario.descricao, frase))
                }
              >
                {frase.replace(/\.$/, '')}
              </button>
            ))}
          </div>
        )}
        <textarea
          id="descricao"
          rows={3}
          maxLength={LIMITES.descricaoMax}
          value={formulario.descricao}
          onChange={(evento) => solicitacao.alterar('descricao', evento.target.value)}
          placeholder="Escreva do seu jeito"
          aria-invalid={Boolean(erros.descricao)}
          aria-describedby={erros.descricao ? 'erro-descricao' : undefined}
        />
        {erros.descricao && (
          <p className="campo__erro" id="erro-descricao">
            {erros.descricao}
          </p>
        )}
      </div>

      <CampoFoto
        foto={formulario.foto}
        processando={foto.processando}
        mensagem={foto.mensagem}
        inputRef={foto.inputRef}
        aoEscolher={foto.escolher}
        aoRemover={foto.remover}
      />

      <details className="dobra" open={Boolean(formulario.contato || erros.contato) || undefined}>
        <summary>Quer que a prefeitura fale com você?</summary>
        <div className={`campo${erros.contato ? ' campo--erro' : ''}`}>
          <label htmlFor="contato">Seu telefone ou e-mail</label>
          <div className="campo__controle">
            <Phone aria-hidden="true" />
            <input
              id="contato"
              type="text"
              maxLength={LIMITES.contatoMax}
              value={formulario.contato}
              onChange={(evento) => solicitacao.alterar('contato', evento.target.value)}
              placeholder="(69) 99999-0000"
              aria-invalid={Boolean(erros.contato)}
              aria-describedby={erros.contato ? 'erro-contato' : undefined}
            />
          </div>
          {erros.contato && (
            <p className="campo__erro" id="erro-contato">
              {erros.contato}
            </p>
          )}
        </div>
      </details>

      <PedidosSemelhantes
        semelhantes={solicitacao.semelhantes}
        consultando={solicitacao.consultandoSemelhantes}
      />

      {avisoFila && (
        <p className="alerta alerta--info" role="status">
          <Clock3 aria-hidden="true" />
          <span>{avisoFila}</span>
        </p>
      )}
      {!online && (
        <p className="alerta alerta--info">
          <WifiOff aria-hidden="true" />
          <span>Sem internet. Vamos guardar o pedido e enviar quando ela voltar.</span>
        </p>
      )}

      <button type="submit" className="botao botao--primario botao--grande" disabled={enviando}>
        {enviando ? (
          <>
            <LoaderCircle className="girando" aria-hidden="true" />
            Enviando
          </>
        ) : online ? (
          <>
            <Send aria-hidden="true" />
            Enviar pedido
          </>
        ) : (
          <>
            <UploadCloud aria-hidden="true" />
            Guardar pedido
          </>
        )}
      </button>
      {cidadao && (
        <p className="formulario__nota">Este pedido fica na conta de {cidadao.nome}.</p>
      )}
    </>
  )
}
