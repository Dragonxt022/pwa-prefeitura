import { useState } from 'react'

export function useLocalizacaoSolicitacao({ aoAlterarLocalizacao }) {
  const [localizando, setLocalizando] = useState(false)
  const [mensagem, setMensagem] = useState('')

  function capturar() {
    if (!navigator.geolocation) {
      setMensagem('Este celular não informa o local. Escreva o nome da rua.')
      return
    }

    setLocalizando(true)
    setMensagem('Procurando onde você está…')
    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        const localizacao = {
          latitude: Number(posicao.coords.latitude.toFixed(6)),
          longitude: Number(posicao.coords.longitude.toFixed(6)),
          precisao: Math.round(posicao.coords.accuracy),
        }
        aoAlterarLocalizacao(localizacao)
        setMensagem('Pronto, marcamos o local onde você está.')
        setLocalizando(false)
      },
      (falha) => {
        setLocalizando(false)
        setMensagem(
          falha.code === falha.PERMISSION_DENIED
            ? 'O celular não deixou ver onde você está. Escreva o nome da rua.'
            : 'Não achamos o local. Tente de novo ou escreva o nome da rua.',
        )
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    )
  }

  function remover() {
    aoAlterarLocalizacao(null)
    setMensagem('Local desmarcado.')
  }

  function limpar() {
    setMensagem('')
  }

  return { localizando, mensagem, capturar, remover, limpar }
}
