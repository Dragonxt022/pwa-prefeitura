import { LOCAL_GPS } from '../../../shared/local-gps.js'

export const LIMITES = {
  descricaoMin: 10,
  descricaoMax: 1200,
  enderecoMin: 5,
  enderecoMax: 200,
  contatoMax: 120,
}

export const FORMULARIO_VAZIO = {
  tipo: '',
  descricao: '',
  endereco: '',
  contato: '',
  cep: '',
  localizacao: null,
  foto: null,
}

export const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export function formatarCep(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 8)
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos
}

export function novoClientId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `pedido-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function temConteudo(formulario) {
  return Object.entries(formulario).some(([campo, valor]) => {
    if (campo === 'localizacao') return Boolean(valor)
    if (campo === 'foto') return Boolean(valor)
    return String(valor ?? '').trim().length > 0
  })
}

export function localInformado(formulario) {
  return (
    Boolean(formulario.localizacao) || formulario.endereco.trim().length >= LIMITES.enderecoMin
  )
}

/** Endereço que será enviado: o GPS vale quando a rua não foi escrita. */
export function enderecoParaEnvio(formulario) {
  const endereco = formulario.endereco.trim()
  if (endereco.length >= LIMITES.enderecoMin || !formulario.localizacao) return endereco
  return endereco ? `${LOCAL_GPS} (${endereco})` : LOCAL_GPS
}

/** A descrição é opcional para o cidadão; a API sempre recebe um texto válido. */
export function descricaoParaEnvio(formulario, tituloServico = '') {
  const descricao = formulario.descricao.trim()
  if (descricao.length >= LIMITES.descricaoMin) return descricao
  const assunto = `pedido sobre ${(tituloServico || formulario.tipo).toLowerCase()}`
  return descricao
    ? `${descricao} (${assunto})`
    : `${assunto[0].toUpperCase()}${assunto.slice(1)}.`
}

export function erroDoLocal(formulario) {
  const endereco = formulario.endereco.trim()
  if (endereco.length > LIMITES.enderecoMax) {
    return `O endereço está muito grande. Use até ${LIMITES.enderecoMax} letras.`
  }
  if (localInformado(formulario)) return ''
  return endereco
    ? 'Escreva um pouco mais: o nome da rua e um número ou lugar conhecido.'
    : 'Toque em “Estou no local” ou escreva o nome da rua.'
}

export function validarFormulario(formulario) {
  const proximos = {}
  if (!formulario.tipo) proximos.tipo = 'Escolha qual é o problema.'
  const local = erroDoLocal(formulario)
  if (local) proximos.endereco = local
  if (formulario.descricao.trim().length > LIMITES.descricaoMax) {
    proximos.descricao = `O texto está muito grande. Use até ${LIMITES.descricaoMax} letras.`
  }
  if (formulario.contato.trim().length > LIMITES.contatoMax) {
    proximos.contato = `O contato está muito grande. Use até ${LIMITES.contatoMax} letras.`
  }
  return proximos
}
