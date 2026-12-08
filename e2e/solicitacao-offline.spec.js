import { expect, test } from '@playwright/test'

// O Service Worker poderia responder do cache e mascarar as falhas simuladas.
test.use({ serviceWorkers: 'block' })

const SERVICO = 'Luz da rua'
const DESCRICAO = 'Lâmpada apagada no teste de envio sem conexão com o servidor.'
const ENDERECO = 'Rua das Acácias, 120 - Centro'

function erro502(route) {
  return route.fulfill({
    status: 502,
    contentType: 'application/json',
    body: JSON.stringify({
      erro: { codigo: 'erro_interno', mensagem: 'Serviço temporariamente indisponível.' },
    }),
  })
}

async function preencherAteEnvio(page) {
  await page.locator('.escolha-servico', { hasText: SERVICO }).click()
  await page.locator('#endereco').fill(ENDERECO)
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.locator('#descricao').fill(DESCRICAO)
}

async function lerFila(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('prefeitura:fila') ?? '[]'))
}

test('envio com 502 fica na fila e é concluído quando o servidor volta', async ({ page }) => {
  await page.goto('/nova-solicitacao')
  await preencherAteEnvio(page)

  await page.route('**/api/solicitacoes', (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    return erro502(route)
  })

  await page.getByRole('button', { name: 'Enviar pedido' }).click()
  await expect(page.getByRole('heading', { name: 'Pedido salvo' })).toBeVisible()

  const fila = await lerFila(page)
  expect(fila).toHaveLength(1)
  expect(fila[0].payload.descricao).toBe(DESCRICAO)
  expect(fila[0].payload.clientId).toBeTruthy()

  await page.unroute('**/api/solicitacoes')

  // Recarregar reinicia o layout, que tenta enviar a fila ao montar.
  await page.goto('/acompanhar')
  await expect
    .poll(async () => (await lerFila(page)).length, { timeout: 20_000 })
    .toBe(0)

  const protocolo = await page.evaluate(
    () => JSON.parse(localStorage.getItem('prefeitura:fila-enviada') ?? 'null')?.protocolo,
  )
  expect(protocolo).toBeTruthy()
  await expect(page.locator('.pedido-card code', { hasText: protocolo }).first()).toBeVisible()
})

test('catálogo salvo mantém o formulário quando a API de serviços falha', async ({
  page,
  context,
}) => {
  await page.goto('/nova-solicitacao')
  await expect(page.locator('.escolha-servico').first()).toBeVisible()

  await page.route('**/api/servicos', erro502)
  await page.reload()
  await expect(page.locator('.escolha-servico').first()).toBeVisible()
  await expect(page.locator('.escolha-servico', { hasText: SERVICO })).toBeVisible()

  // Sem rede, o envio nem chega a chamar a API: vai direto para a fila.
  await context.setOffline(true)
  await preencherAteEnvio(page)
  await page.getByRole('button', { name: 'Guardar pedido' }).click()
  await expect(page.getByRole('heading', { name: 'Pedido salvo' })).toBeVisible()

  const fila = await lerFila(page)
  expect(fila).toHaveLength(1)
  expect(fila[0].payload.endereco).toBe(ENDERECO)
})

test('pedido só com o GPS é enviado sem escrever rua nem descrição', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: -9.3631, longitude: -62.5852 })
  await page.goto('/nova-solicitacao')
  await page.locator('.escolha-servico', { hasText: SERVICO }).click()

  // Sem local, o botão explica o que falta.
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByRole('alert')).toContainText('Estou no local')

  await page.getByRole('button', { name: 'Estou no local' }).click()
  await expect(page.getByText('Local marcado', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar' }).click()

  const envio = page.waitForRequest(
    (requisicao) =>
      requisicao.method() === 'POST' && requisicao.url().endsWith('/api/solicitacoes'),
  )
  await page.getByRole('button', { name: 'Enviar pedido' }).click()
  const corpo = (await envio).postDataJSON()
  expect(corpo.endereco).toBe('Local marcado pelo GPS')
  expect(corpo.descricao).toBe('Pedido sobre luz da rua.')
  await expect(page.getByRole('heading', { name: 'Pedido enviado!' })).toBeVisible()
})
