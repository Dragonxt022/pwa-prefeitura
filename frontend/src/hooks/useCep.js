import { useRef, useState } from 'react'
import { consultarCep } from '../servicos/cep'

export function useCep({ cep, endereco, online, limiteEndereco, aoAlterarEndereco }) {
  const [buscando, setBuscando] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const enderecoRef = useRef(null)

  async function buscar() {
    const digitos = cep.replace(/\D/g, '')
    if (digitos.length !== 8) {
      setMensagem('O CEP tem 8 números. Confira e tente de novo.')
      return
    }
    if (!online) {
      setMensagem('Sem internet. Escreva o nome da rua.')
      return
    }

    setBuscando(true)
    setMensagem('')
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 7000)

    try {
      const dados = await consultarCep(digitos, { signal: controller.signal })
      if (dados.erro) {
        setMensagem('CEP não encontrado. Confira os números.')
        return
      }

      const numeroAtual = endereco.match(/,\s*(\d+[A-Za-z]?)/)?.[1]
      const logradouro = [dados.logradouro, numeroAtual].filter(Boolean).join(', ')
      const resultado = [logradouro, dados.bairro, dados.localidade]
        .filter(Boolean)
        .join(' - ')
        .slice(0, limiteEndereco)

      if (resultado) {
        aoAlterarEndereco(resultado)
        setMensagem(
          `Achamos a rua em ${dados.localidade}/${dados.uf}. Agora escreva o número.`,
        )
        requestAnimationFrame(() => enderecoRef.current?.focus())
      } else {
        setMensagem('Esse CEP não diz o nome da rua. Escreva o nome da rua.')
      }
    } catch (erro) {
      setMensagem(
        erro?.name === 'AbortError'
          ? 'Demorou demais. Escreva o nome da rua.'
          : 'Não deu para procurar o CEP. Escreva o nome da rua.',
      )
    } finally {
      window.clearTimeout(timer)
      setBuscando(false)
    }
  }

  function limpar() {
    setMensagem('')
  }

  return { buscando, mensagem, buscar, limpar, enderecoRef }
}
