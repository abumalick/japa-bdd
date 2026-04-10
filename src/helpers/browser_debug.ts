import path from 'node:path'
import fs from 'node:fs/promises'
import type { TestContext } from '@japa/runner/core'
import type { Page } from 'playwright'

export interface BrowserDebugOptions {
  outputDir?: string
}

interface PageLike {
  page: Page
}

export function enableDebugCapture(
  pageOrPageObject: Page | PageLike,
  ctx: TestContext,
  options: BrowserDebugOptions = {}
) {
  const playwrightPage = 'page' in pageOrPageObject ? pageOrPageObject.page : pageOrPageObject

  const consoleMessages: Array<{ type: string; text: string; timestamp: number }> = []

  playwrightPage.on('console', (msg) => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
      timestamp: Date.now(),
    })
  })

  ctx.cleanup(async (hasError) => {
    if (!hasError || !pageOrPageObject) return

    try {
      const outputDir = options.outputDir || process.cwd()
      const tmpDir = path.join(outputDir, 'tmp')
      await fs.mkdir(tmpDir, { recursive: true })

      const timestamp = Date.now()
      const sanitizedName =
        ctx.test?.title
          .replace(/[^a-z0-9]/gi, '_')
          .toLowerCase()
          .slice(0, 50) || 'test'
      const baseName = `${sanitizedName}_${timestamp}`

      const screenshotPath = path.join(tmpDir, `${baseName}_screenshot.png`)
      await playwrightPage.screenshot({ path: screenshotPath, fullPage: true })
      console.log(`📸 Screenshot: ${screenshotPath}`)

      const snapshotPath = path.join(tmpDir, `${baseName}_snapshot.txt`)
      try {
        const snapshot = await playwrightPage.locator('body').ariaSnapshot()
        await fs.writeFile(snapshotPath, snapshot)
        console.log(`📋 Snapshot: ${snapshotPath}`)
      } catch {
        // Accessibility snapshot not available, skip
      }

      const htmlPath = path.join(tmpDir, `${baseName}_content.html`)
      const htmlContent = await playwrightPage.content()
      await fs.writeFile(htmlPath, htmlContent)
      console.log(`📄 HTML: ${htmlPath}`)

      if (consoleMessages.length > 0) {
        const consoleLogPath = path.join(tmpDir, `${baseName}_console.log`)
        const formattedLogs = consoleMessages
          .map((msg) => {
            const emoji = getConsoleEmoji(msg.type)
            return `${emoji} [${msg.type.toUpperCase()}] ${msg.text}`
          })
          .join('\n')
        await fs.writeFile(consoleLogPath, formattedLogs)
        console.log(`💬 Console logs: ${consoleLogPath}`)

        console.log('\n📱 Browser Console Output:')
        console.log('─'.repeat(80))
        consoleMessages.forEach((msg) => {
          const emoji = getConsoleEmoji(msg.type)
          console.log(`  ${emoji} [${msg.type.toUpperCase()}] ${msg.text}`)
        })
        console.log('─'.repeat(80))
      }

      console.log(`🔗 URL: ${playwrightPage.url()}`)
    } catch (captureError) {
      console.error('❌ Failed to capture debug info:', captureError)
    }
  })
}

function getConsoleEmoji(type: string): string {
  const emojiMap: Record<string, string> = {
    log: '📝',
    info: 'ℹ️',
    warn: '⚠️',
    error: '❌',
    debug: '🐛',
  }
  return emojiMap[type] || '💬'
}
