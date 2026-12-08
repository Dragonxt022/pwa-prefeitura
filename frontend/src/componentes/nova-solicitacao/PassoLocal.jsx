import { ArrowRight, LoaderCircle, MapPin } from 'lucide-react'
import { LIMITES } from '../../utils/solicitacao'
import CampoLocalizacao from './CampoLocalizacao'
import PedidosSemelhantes from './PedidosSemelhantes'

export default function PassoLocal({ solicitacao }) {
  const { formulario, erros, localizacao, cidadao } = solicitacao
  const { buscando, mensagem, buscar, enderecoRef } = solicitacao.cep

  return (
    <>
      <CampoLocalizacao
        localizacao={formulario.localizacao}
        localizando={localizacao.localizando}
        mensagem={localizacao.mensagem}
        aoCapturar={localizacao.capturar}
        aoRemover={localizacao.remover}
      />

      <div className={`campo${erros.endereco ? ' campo--erro' : ''}`}>
        <label htmlFor="endereco">
          {formulario.localizacao ? 'Quer escrever a rua? (se quiser)' : 'Ou escreva o endereço'}
        </label>
        <div className="campo__controle">
          <MapPin aria-hidden="true" />
          <input
            ref={enderecoRef}
            id="endereco"
            type="text"
            autoComplete="street-address"
            maxLength={LIMITES.enderecoMax}
            value={formulario.endereco}
            onChange={(evento) => solicitacao.alterar('endereco', evento.target.value)}
            placeholder="Rua, número ou lugar conhecido"
            aria-invalid={Boolean(erros.endereco)}
            aria-describedby={erros.endereco ? 'erro-endereco' : undefined}
          />
        </div>
        {erros.endereco && (
          <p className="campo__erro" id="erro-endereco" role="alert">
            {erros.endereco}
          </p>
        )}
        {cidadao && formulario.endereco && (
          <p className="campo__ajuda">
            Usamos o endereço da sua conta. Se o problema é em outro lugar, troque.
          </p>
        )}
      </div>

      <details className="dobra">
        <summary>Não sabe o nome da rua? Use o CEP</summary>
        <div className="campo">
          <label htmlFor="cep">CEP</label>
          <div className="campo__controle campo__controle--cep">
            <input
              id="cep"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={9}
              value={formulario.cep}
              onChange={(evento) => solicitacao.alterarCep(evento.target.value)}
              placeholder="00000-000"
            />
            <button
              type="button"
              className="botao botao--secundario"
              onClick={buscar}
              disabled={buscando}
            >
              {buscando && <LoaderCircle className="girando" aria-hidden="true" />}
              {buscando ? 'Procurando' : 'Procurar rua'}
            </button>
          </div>
          <p className="campo__ajuda campo__ajuda--status" role="status">
            {mensagem}
          </p>
        </div>
      </details>

      <PedidosSemelhantes
        semelhantes={solicitacao.semelhantes}
        consultando={solicitacao.consultandoSemelhantes}
      />

      <button type="submit" className="botao botao--primario botao--grande">
        Continuar
        <ArrowRight aria-hidden="true" />
      </button>
    </>
  )
}
