// ============================================================
// Revenue Recovery Engine — Synthetic data (deterministic)
// Single source of truth. Segment-level headline numbers are
// authoritative constants (match the ABC Chevrolet spec exactly);
// the 18,000 per-customer records are generated to be consistent
// with them so every table / distribution reconciles.
// ============================================================

// ---- deterministic RNG (mulberry32) ----
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20260804)
const rng = (min, max) => min + rand() * (max - min)
const rint = (min, max) => Math.floor(rng(min, max + 1))
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const pickw = (items) => {
  // items: [{v, w}]
  const total = items.reduce((s, i) => s + i.w, 0)
  let r = rand() * total
  for (const it of items) { r -= it.w; if (r <= 0) return it.v }
  return items[items.length - 1].v
}

// ============================================================
// Authoritative segment definitions (spec numbers)
// atRisk sums to 2,800,000 ; recoverable sums to 1,100,000
// ============================================================
export const SEGMENTS = [
  {
    key: 'warranty', name: 'Warranty / Free Service', short: 'Warranty', color: 'var(--seg-warranty)', hex: '#2a78d6',
    count: 2500, atRisk: 140000, recoverable: 55000,
    treatment: 'Onboarding, education, trust building, future paid-service preparation',
    riskMix: { high: 0.05, medium: 0.20, low: 0.75 },
    icon: '🛡️',
  },
  {
    key: 'firstpaid', name: 'First Paid Service Due', short: 'First Paid', color: 'var(--seg-firstpaid)', hex: '#1baf7a',
    count: 1200, atRisk: 520000, recoverable: 290000,
    treatment: '3-year / 5-year service package campaign, service reminder, advisor follow-up',
    riskMix: { high: 0.34, medium: 0.46, low: 0.20 },
    icon: '🔧',
  },
  {
    key: 'healthy', name: 'Healthy Regular Service', short: 'Healthy', color: 'var(--seg-healthy)', hex: '#008300',
    count: 5500, atRisk: 160000, recoverable: 50000,
    treatment: 'Loyalty engagement, seasonal reminders, normal lifecycle communication',
    riskMix: { high: 0.03, medium: 0.15, low: 0.82 },
    icon: '💚',
  },
  {
    key: 'medium', name: 'Medium-Risk Monitoring', short: 'Medium Risk', color: 'var(--seg-medium)', hex: '#eda100',
    count: 2000, atRisk: 340000, recoverable: 150000,
    treatment: 'Preventive reminders, satisfaction check, soft offer, risk monitoring',
    riskMix: { high: 0.22, medium: 0.60, low: 0.18 },
    icon: '📡',
  },
  {
    key: 'lapsed', name: 'Lapsed / Dormant', short: 'Lapsed', color: 'var(--seg-lapsed)', hex: '#eb6834',
    count: 3500, atRisk: 980000, recoverable: 300000,
    treatment: 'Win-back campaign, free health check, pickup/drop offer, transparent pricing message',
    riskMix: { high: 0.62, medium: 0.30, low: 0.08 },
    icon: '🕰️',
  },
  {
    key: 'quality', name: 'Quality Issue / Complaint Risk', short: 'Quality Issue', color: 'var(--seg-quality)', hex: '#e34948',
    count: 2000, atRisk: 560000, recoverable: 230000,
    treatment: 'Goodwill recovery, free inspection, service manager callback, dealer corrective action',
    riskMix: { high: 0.55, medium: 0.35, low: 0.10 },
    icon: '⚠️',
  },
  {
    key: 'ownership', name: 'Ownership / Data Validation', short: 'Data Validation', color: 'var(--seg-ownership)', hex: '#4a3aa7',
    count: 1300, atRisk: 100000, recoverable: 25000,
    treatment: 'Validate owner, vehicle, contactability, duplicates; suppress wrong campaigns',
    riskMix: { high: 0.12, medium: 0.28, low: 0.60 },
    icon: '🪪',
  },
]

export const TOTAL_CUSTOMERS = SEGMENTS.reduce((s, x) => s + x.count, 0) // 18,000
export const TOTAL_AT_RISK = SEGMENTS.reduce((s, x) => s + x.atRisk, 0)  // 2,800,000
export const TOTAL_RECOVERABLE = SEGMENTS.reduce((s, x) => s + x.recoverable, 0) // 1,100,000

// ============================================================
// Per-customer generation
// ============================================================
const FIRST = ['James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Chris', 'Karen', 'Daniel', 'Nancy', 'Matthew', 'Lisa', 'Anthony', 'Betty', 'Mark', 'Sandra', 'Donald', 'Ashley', 'Steven', 'Kimberly', 'Andrew', 'Emily', 'Joshua', 'Donna', 'Kevin', 'Michelle', 'Brian', 'Carol']
const LAST = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores']
const MODELS = [
  { m: 'Silverado 1500', v: 2200 }, { m: 'Equinox', v: 1350 }, { m: 'Malibu', v: 900 },
  { m: 'Tahoe', v: 2600 }, { m: 'Trax', v: 780 }, { m: 'Traverse', v: 1600 },
  { m: 'Blazer', v: 1500 }, { m: 'Colorado', v: 1400 }, { m: 'Suburban', v: 2900 },
  { m: 'Camaro', v: 1700 },
]
const CHANNELS = ['SMS', 'Email', 'WhatsApp', 'Phone']
const CITIES = ['Springfield', 'Riverside', 'Fairview', 'Georgetown', 'Franklin', 'Clinton', 'Madison', 'Arlington', 'Salem', 'Ashland']

const REASONS = {
  warranty: ['New owner onboarding', 'Approaching first paid service', 'Low engagement to date'],
  firstpaid: ['Warranty expiring soon', 'No package purchased', 'Overdue first paid RO', 'Price sensitivity signal'],
  healthy: ['Stable service cadence', 'Seasonal reminder due', 'Loyalty upsell window'],
  medium: ['Service interval slipping', 'Declining visit frequency', 'Soft satisfaction dip', 'Competitor pricing exposure'],
  lapsed: ['No visit > 18 months', 'Warranty long expired', 'Switched to independent shop', 'Moved / contactability decay'],
  quality: ['Repeat repair on same issue', 'Open complaint unresolved', 'Detractor NPS score', 'Long delivery / wait time'],
  ownership: ['Ownership change unverified', 'Duplicate profile suspected', 'Invalid contact details', 'Missing service history'],
}
const RECS = {
  warranty: 'Onboarding + trust-building sequence',
  firstpaid: '3Y/5Y service package offer + advisor call',
  healthy: 'Loyalty / preventive reminder',
  medium: 'Preventive reminder + soft offer',
  lapsed: 'Win-back offer + free health check',
  quality: 'Service manager callback + goodwill coupon',
  ownership: 'Route to data validation + suppress outreach',
}
const OFFERS = {
  warranty: 'Welcome / education',
  firstpaid: '3Y Service Package',
  healthy: 'Loyalty Points',
  medium: '15% Preventive Service',
  lapsed: 'Win-back: Free Health Check',
  quality: 'Goodwill Coupon $75',
  ownership: 'No offer (suppress)',
}

function riskTier(mix) {
  const r = rand()
  if (r < mix.high) return 'High'
  if (r < mix.high + mix.medium) return 'Medium'
  return 'Low'
}
function churnFromTier(tier) {
  if (tier === 'High') return rng(0.62, 0.94)
  if (tier === 'Medium') return rng(0.34, 0.60)
  return rng(0.03, 0.30)
}

function vin() {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'
  let s = '1GC'
  for (let i = 0; i < 14; i++) s += chars[Math.floor(rand() * chars.length)]
  return s
}
const pad = (n, w) => String(n).padStart(w, '0')

function daysAgo(d) {
  const base = new Date(2026, 7, 4) // 2026-08-04
  const dt = new Date(base.getTime() - d * 86400000)
  return dt.toISOString().slice(0, 10)
}

export const customers = []
let cid = 1
for (const seg of SEGMENTS) {
  // per-customer weight for revenue distribution (lognormal-ish)
  const weights = []
  for (let i = 0; i < seg.count; i++) weights.push(Math.pow(rng(0.3, 1), 1.8) + 0.15)
  const wsum = weights.reduce((a, b) => a + b, 0)

  for (let i = 0; i < seg.count; i++) {
    const tier = riskTier(seg.riskMix)
    const churn = churnFromTier(tier)
    const model = pickw(MODELS.map((x) => ({ v: x.m, w: x.v })))
    const year = rint(2015, 2024)
    const w = weights[i] / wsum
    const atRisk = Math.round(seg.atRisk * w)
    const recoverable = Math.round(seg.recoverable * w)
    const clv = Math.round(rng(3200, 14500))
    const recoveryProb = seg.recoverable / seg.atRisk
    const contactValid = seg.key === 'ownership' ? rand() > 0.45 : rand() > 0.08
    const consent = rand() > 0.06
    const fn = pick(FIRST), ln = pick(LAST)

    customers.push({
      id: 'C' + pad(cid, 5),
      name: fn + ' ' + ln,
      seg: seg.key,
      vin: vin(),
      vehicle: 'Chevrolet ' + model,
      model,
      year,
      city: pick(CITIES),
      tier,
      churn: +churn.toFixed(3),
      score: Math.round(churn * 100),
      atRisk,
      recoverable,
      clv,
      recoveryProb: +recoveryProb.toFixed(2),
      lastVisitDays: seg.key === 'lapsed' ? rint(540, 1100) : seg.key === 'healthy' ? rint(30, 160) : rint(90, 520),
      channel: contactValid ? pickw([{ v: 'SMS', w: 3 }, { v: 'Email', w: 3 }, { v: 'WhatsApp', w: 2 }, { v: 'Phone', w: 1.2 }]) : 'None',
      contactValid,
      consent,
      reason: pick(REASONS[seg.key]),
      rec: RECS[seg.key],
      offer: OFFERS[seg.key],
      nps: seg.key === 'quality' ? rint(0, 5) : rint(5, 10),
      csi: seg.key === 'quality' ? rint(58, 78) : rint(78, 98),
      repeatRepair: seg.key === 'quality' ? rand() > 0.4 : rand() > 0.9,
      openComplaint: seg.key === 'quality' ? rand() > 0.5 : rand() > 0.95,
      duplicate: seg.key === 'ownership' ? rand() > 0.6 : rand() > 0.97,
      confidence: +rng(0.71, 0.96).toFixed(2),
    })
    cid++
  }
}

cid = null

export default customers
