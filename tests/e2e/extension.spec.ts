import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, expect, test } from '@playwright/test'

test('unpacked extension overrides new tab, keeps minimal permissions and makes no default requests', async () => {
  const extensionPath = resolve('.output/chrome-mv3')
  const userDataDir = mkdtempSync(join(tmpdir(), 'raha-extension-'))
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  })
  try {
    const page = await context.newPage()
    const externalRequests: string[] = []
    const errors: string[] = []
    page.on('request', (request) => {
      const url = request.url()
      if (/^https?:/.test(url)) externalRequests.push(url)
    })
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })

    await page.goto('chrome://newtab/')
    await expect(page).toHaveURL(/^chrome-extension:\/\/[a-p]{32}\/newtab\.html$/)
    await expect(page).toHaveTitle('Raha')
    await expect(page.locator('.widget-shell')).toHaveCount(9)
    await expect(
      page.locator('.weather-card').getByRole('button', { name: 'Set up city' }),
    ).toBeVisible()
    await expect(
      page.locator('.market-card').getByRole('button', { name: 'Turn on markets' }),
    ).toBeVisible()
    await expect(
      page.locator('.reading-card').getByRole('button', { name: 'Add a feed' }),
    ).toBeVisible()

    const manifest = (await page.evaluate('chrome.runtime.getManifest()')) as {
      permissions?: string[]
      optional_permissions?: string[]
      optional_host_permissions?: string[]
      host_permissions?: string[]
      chrome_url_overrides?: Record<string, string>
      background?: unknown
    }
    expect(manifest.permissions).toEqual(['storage', 'favicon'])
    expect(manifest.optional_permissions).toEqual(['bookmarks'])
    expect(manifest.optional_host_permissions).toEqual(['https://*/*'])
    expect(manifest.host_permissions).toBeUndefined()
    expect(manifest.chrome_url_overrides).toEqual({ newtab: 'newtab.html' })
    expect(manifest.background).toBeUndefined()
    expect(externalRequests).toEqual([])
    expect(errors).toEqual([])

    // Notes persist in chrome.storage.local across reloads too.
    await page.locator('.notes-card #notes-textarea').fill('Remember the milk')
    await expect
      .poll(async () => {
        const storedNotes = (await page.evaluate('chrome.storage.local.get("raha.notes")')) as {
          'raha.notes'?: { note?: string }
        }
        return storedNotes['raha.notes']?.note
      })
      .toBe('Remember the milk')

    // Settings persist in chrome.storage.local across reloads.
    await page.getByRole('button', { name: 'Open settings' }).click()
    await page.selectOption('#settings-language', 'fa')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.locator('dialog[open] .dialog-head .icon-btn').click()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('.weather-card')).toContainText('انتخاب شهر')
    await expect(page.locator('.notes-card #notes-textarea')).toHaveValue('Remember the milk')

    const stored = (await page.evaluate('chrome.storage.local.get("raha.settings")')) as {
      'raha.settings'?: { language?: string }
    }
    expect(stored['raha.settings']?.language).toBe('fa')
  } finally {
    await context.close()
  }
})
