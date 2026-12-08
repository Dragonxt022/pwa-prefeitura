import { expect, test } from '@playwright/test'

test('o pedido é feito sem conta e a conta só é oferecida depois do envio', async ({ page }) => {
  await page.goto('/nova-solicitacao?tipo=iluminacao')

  await expect(page.getByRole('heading', { name: 'Onde é?' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Criar conta' })).toHaveCount(0)
  await page.locator('#endereco').fill('Rua da Conta, 45 - Centro')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Lâmpada apagada' }).click()
  await expect(page.locator('#descricao')).toHaveValue('Lâmpada apagada.')
  await page.getByRole('button', { name: 'Enviar pedido' }).click()

  await expect(page.getByRole('heading', { name: 'Pedido enviado!' })).toBeVisible()
  await page.getByRole('link', { name: /Criar uma conta/ }).click()
  await expect(page).toHaveURL(/\/perfil$/)
  await expect(page.getByRole('tab', { name: 'Criar conta' })).toBeVisible()
})
