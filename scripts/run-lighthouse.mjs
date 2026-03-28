import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import lighthouse from 'lighthouse'
import { launch } from 'chrome-launcher'

const host = '127.0.0.1'
const defaultPort = Number(process.env.LIGHTHOUSE_PORT ?? 3100)
const cookie = process.env.LIGHTHOUSE_COOKIE?.trim()
const reportDir = path.resolve('docs', 'lighthouse')

const routes = [
  { path: '/login', label: 'login', requiresAuth: false },
  { path: '/dashboard', label: 'dashboard', requiresAuth: true },
  { path: '/pos', label: 'pos', requiresAuth: true },
  { path: '/reports/sales', label: 'reports-sales', requiresAuth: true },
  { path: '/stock/opname', label: 'stock-opname', requiresAuth: true },
  { path: '/settings', label: 'settings', requiresAuth: true },
]

fs.mkdirSync(reportDir, { recursive: true })

function getNpmCommand() {
  return process.platform === 'win32'
    ? { command: 'cmd.exe', args: ['/c', 'npm'] }
    : { command: 'npm', args: [] }
}

function findOpenPort(startPort) {
  return new Promise((resolve, reject) => {
    const tryPort = (port) => {
      const server = net.createServer()
      server.unref()
      server.once('error', (error) => {
        server.close()
        if (error.code === 'EADDRINUSE') {
          tryPort(port + 1)
          return
        }

        reject(error)
      })
      server.listen(port, host, () => {
        const address = server.address()
        if (!address || typeof address === 'string') {
          reject(new Error('Failed to resolve an open port'))
          return
        }

        server.close(() => resolve(address.port))
      })
    }

    tryPort(startPort)
  })
}

function spawnServer(port) {
  const npm = getNpmCommand()
  return spawn(
    npm.command,
    [...npm.args, 'run', 'start', '--', '--hostname', host, '--port', String(port)],
    {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'ignore',
    }
  )
}

async function waitForServer(url) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: 'manual' })
      if (response.status < 500) {
        return
      }
    } catch {}

    await delay(1000)
  }

  throw new Error(`Server did not become ready at ${url}`)
}

async function inspectRoute(url) {
  const headers = cookie ? { cookie } : undefined
  const response = await fetch(url, {
    headers,
    redirect: 'manual',
  })

  return {
    status: response.status,
    location: response.headers.get('location'),
  }
}

async function runAudit(url, label) {
  const chrome = await launch({
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage'],
  })

  try {
    const result = await lighthouse(url, {
      port: chrome.port,
      output: 'html',
      logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      extraHeaders: cookie ? { Cookie: cookie } : undefined,
    })

    if (!result?.lhr || typeof result.report !== 'string') {
      throw new Error(`Lighthouse did not return a report for ${url}`)
    }

    const htmlPath = path.join(reportDir, `${label}.html`)
    const jsonPath = path.join(reportDir, `${label}.json`)

    fs.writeFileSync(htmlPath, result.report)
    fs.writeFileSync(jsonPath, JSON.stringify(result.lhr, null, 2))

    return {
      route: url,
      label,
      audited: true,
      performance: Math.round((result.lhr.categories.performance?.score ?? 0) * 100),
      accessibility: Math.round((result.lhr.categories.accessibility?.score ?? 0) * 100),
      bestPractices: Math.round((result.lhr.categories['best-practices']?.score ?? 0) * 100),
      seo: Math.round((result.lhr.categories.seo?.score ?? 0) * 100),
      htmlPath,
      jsonPath,
    }
  } finally {
    await chrome.kill()
  }
}

function writeSummary(baseUrl, results) {
  const lines = [
    '# Lighthouse Audit Summary',
    '',
    `- Base URL: \`${baseUrl}\``,
    `- Cookie provided: ${cookie ? 'yes' : 'no'}`,
    `- Generated at: ${new Date().toISOString()}`,
    '',
    '| Route | Status | Performance | Accessibility | Best Practices | SEO | Notes |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ]

  for (const result of results) {
    if (result.audited) {
      lines.push(
        `| \`${result.route}\` | audited | ${result.performance} | ${result.accessibility} | ${result.bestPractices} | ${result.seo} | Reports saved as \`${path.basename(result.htmlPath)}\` and \`${path.basename(result.jsonPath)}\` |`
      )
      continue
    }

    lines.push(
      `| \`${result.route}\` | skipped | - | - | - | - | ${result.note} |`
    )
  }

  lines.push(
    '',
    'Protected dashboard routes require a valid authenticated cookie. Set `LIGHTHOUSE_COOKIE` to rerun full authenticated audits.'
  )

  fs.writeFileSync(path.join(reportDir, 'SUMMARY.md'), `${lines.join('\n')}\n`)
}

const port = await findOpenPort(defaultPort)
const baseUrl = `http://${host}:${port}`
const server = spawnServer(port)

try {
  await waitForServer(`${baseUrl}/login`)

  const results = []
  for (const route of routes) {
    const url = `${baseUrl}${route.path}`
    const inspection = await inspectRoute(url)

    if (route.requiresAuth && !cookie && inspection.location?.includes('/login')) {
      results.push({
        route: url,
        audited: false,
        note: 'Redirects to /login without authenticated cookie.',
      })
      continue
    }

    if (inspection.status >= 300 && inspection.status < 400 && inspection.location) {
      results.push({
        route: url,
        audited: false,
        note: `Redirected to ${inspection.location}.`,
      })
      continue
    }

    results.push(await runAudit(url, route.label))
  }

  writeSummary(baseUrl, results)
} finally {
  server.kill('SIGTERM')
}
