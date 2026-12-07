import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

const pasta = mkdtempSync(join(tmpdir(), 'semelhantes-'))
const diasAtras = (dias) => new Date(Date.now() - dias * 86_400_000).toISOString()
const pedido = (numero, extra) => ({
  protocolo: `PREF-2026-00000${numero}`,
  tipo: 'limpeza',
  tipoTitulo: 'Limpeza',
  descricao: 'Entulho na calçada',
  status: 'recebida',
  criadoEm: diasAtras(60),
  atualizadoEm: diasAtras(60),
  historico: [],
  transferencias: [],
  ...extra,
})

process.env.DATA_FILE = join(pasta, 'estado.json')
writeFileSync(process.env.DATA_FILE, JSON.stringify({
  solicitacoes: [
    pedido(1, { endereco: 'Rua das Flores, 120', foto: 'data:image/jpeg;base64,AAAA' }),
    pedido(2, { endereco: 'Rua Encerrada, 10', status: 'concluida' }),
    pedido(3, { endereco: 'Linha A', localizacao: { latitude: -9.36, longitude: -62.58 } }),
  ],
}))

const { listarSemelhantes } = await import('../src/servicos/solicitacoes.js')
after(() => rmSync(pasta, { recursive: true, force: true }))

const consultar = (endereco, coordenadas = {}) =>
  listarSemelhantes({ tipo: 'limpeza', endereco, ...coordenadas })

test('pedido antigo em aberto avisa com a faixa de tempo, sem dados do pedido', () => {
  assert.deepEqual(consultar('Rua das Flores, 120'), [{
    tipo: 'limpeza',
    tipoTitulo: 'Limpeza',
    status: 'recebida',
    distanciaMetros: null,
    abertoHa: 'mais_de_30_dias',
  }])
})

test('problema que volta depois de concluído não gera aviso', () => {
  assert.deepEqual(consultar('Rua Encerrada, 10'), [])
})

test('GPS só avisa dentro de 50 m', () => {
  const longitude = -62.58
  const perto = consultar('Travessa Ipê, 4', { latitude: -9.3602, longitude })
  assert.equal(perto.length, 1)
  assert.ok(perto[0].distanciaMetros <= 50)
  assert.deepEqual(consultar('Travessa Ipê, 4', { latitude: -9.36225, longitude }), [])
})
