import puppeteer from 'puppeteer-core'
import fs from 'fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const URL = 'http://localhost:5173'
const OUT = 'docs/screenshots'
fs.mkdirSync(OUT, { recursive: true })

const W = 1440
const SCALE = 1.5

const TABS = [
  { nav: 'Executive', key: 'exec', subs: ['Overview', 'Dealer Benchmarking', 'Approval Queue', 'Priority Alerts'] },
  { nav: 'Customer 360', key: 'c360', subs: ['Customer Universe', 'Customer 360 Profile', 'Lifecycle Segmentation', 'Data Quality & Validation'] },
  { nav: 'Leakage', key: 'leak', subs: ['Leakage Overview', 'Opportunity Prioritization', 'Leakage Categories', 'Financial Assumptions'] },
  { nav: 'Risk', key: 'risk', subs: ['Risk Overview', 'Customer Risk Queue', 'Model Explanation', 'Risk Movement'] },
  { nav: 'Drivers', key: 'driver', subs: ['Driver Overview', 'Complaint & Sentiment', 'Repeat Repair', 'Dealer Action Board'] },
  { nav: 'Next Best Action', key: 'nba', subs: ['Recommendation Queue', 'Campaign Builder', 'Offer Library', 'Advisor Task Queue'] },
  { nav: 'Monitoring', key: 'monitor', subs: ['Performance Overview', 'Campaign Performance', 'Model Monitoring', 'Learning Loop'] },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function clickByText(page, selector, text) {
  return page.evaluate((sel, t) => {
    const els = [...document.querySelectorAll(sel)]
    const el = els.find((e) => e.textContent.trim().toLowerCase().includes(t.toLowerCase()))
    if (el) { el.click(); return true }
    return false
  }, selector, text)
}

async function shootFull(page, name) {
  await sleep(700)
  const ch = await page.evaluate(() => {
    const c = document.querySelector('.content')
    return c ? c.scrollHeight : document.body.scrollHeight
  })
  const total = Math.min(6000, Math.ceil(ch + 132))
  await page.setViewport({ width: W, height: total, deviceScaleFactor: SCALE })
  await sleep(650)
  await page.screenshot({ path: `${OUT}/${name}.png` })
  await page.setViewport({ width: W, height: 900, deviceScaleFactor: SCALE })
  console.log('  saved', name, `(${W}x${total})`)
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--force-device-scale-factor=1'] })
const page = await browser.newPage()
await page.setViewport({ width: W, height: 900, deviceScaleFactor: SCALE })
await page.goto(URL, { waitUntil: 'networkidle0' })
await sleep(1200)

for (const tab of TABS) {
  console.log('TAB', tab.nav)
  await clickByText(page, '.nav-item', tab.nav)
  await sleep(700)
  for (let i = 0; i < tab.subs.length; i++) {
    await clickByText(page, '.subtab', tab.subs[i])
    await shootFull(page, `${tab.key}-${i + 1}`)
  }
}

// ---- bonus interaction screenshots ----
console.log('INTERACTIONS')
// Ask AI modal
await clickByText(page, '.nav-item', 'Executive')
await sleep(500)
await clickByText(page, '.btn', 'Ask AI')
await sleep(500)
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.modal .btn')].find((x) => x.textContent.includes('top revenue recovery'))
  if (b) b.click()
})
await sleep(700)
await page.screenshot({ path: `${OUT}/x-askai.png` })

// Customer profile drawer
await clickByText(page, '.nav-item', 'Customer 360')
await sleep(500)
await clickByText(page, '.subtab', 'Customer 360 Profile')
await sleep(700)
await page.evaluate(() => { const r = document.querySelector('table.tbl tbody tr'); if (r) r.click() })
await sleep(800)
await page.screenshot({ path: `${OUT}/x-drawer.png` })

// Risk explanation drawer
await clickByText(page, '.nav-item', 'Risk')
await sleep(500)
await clickByText(page, '.subtab', 'Customer Risk Queue')
await sleep(700)
await page.evaluate(() => { const r = document.querySelector('table.tbl tbody tr'); if (r) r.click() })
await sleep(800)
await page.screenshot({ path: `${OUT}/x-explain.png` })

await browser.close()
console.log('DONE')
