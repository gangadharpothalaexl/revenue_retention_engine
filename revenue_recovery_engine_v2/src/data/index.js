// ============================================================
// Derived aggregates + supporting datasets
// Everything downstream reads from here so the app reconciles.
// ============================================================
import customers, { SEGMENTS, TOTAL_CUSTOMERS, TOTAL_AT_RISK, TOTAL_RECOVERABLE } from './generate.js'

export { customers, SEGMENTS, TOTAL_CUSTOMERS, TOTAL_AT_RISK, TOTAL_RECOVERABLE }

const seg = (k) => SEGMENTS.find((s) => s.key === k)

// ---- risk tiers ----
export const riskCounts = customers.reduce(
  (a, c) => { a[c.tier]++; a.total++; return a },
  { High: 0, Medium: 0, Low: 0, total: 0 }
)

export const riskDistribution = [
  { name: 'High', value: riskCounts.High, color: '#d03b3b' },
  { name: 'Medium', value: riskCounts.Medium, color: '#fab219' },
  { name: 'Low', value: riskCounts.Low, color: '#0ca30c' },
]

// revenue-weighted risk
export const revenueWeightedRisk = customers.reduce((s, c) => s + c.atRisk * c.churn, 0)

// ---- segment aggregate table ----
export const segmentStats = SEGMENTS.map((s) => {
  const rows = customers.filter((c) => c.seg === s.key)
  const high = rows.filter((c) => c.tier === 'High').length
  return {
    ...s,
    high,
    avgScore: Math.round(rows.reduce((a, c) => a + c.score, 0) / rows.length),
    recoveryProb: s.recoverable / s.atRisk,
    coverage: 1,
    pctOfBase: s.count / TOTAL_CUSTOMERS,
    avgClv: Math.round(rows.reduce((a, c) => a + c.clv, 0) / rows.length),
  }
})

// ============================================================
// Headline KPIs (authoritative)
// ============================================================
export const KPI = {
  managedCustomers: TOTAL_CUSTOMERS,
  segmented: TOTAL_CUSTOMERS,
  unclassified: 0,
  coverageRate: 1.0,
  revenueAtRisk: TOTAL_AT_RISK,
  recoverableRevenue: TOTAL_RECOVERABLE,
  highRisk: riskCounts.High,
  recoveredRevenue: 612000,      // realized to date
  campaignRoi: 4.2,
  netRecovery: 612000 - 146000,
  retentionLift: 0.086,
  churnReduction: 0.072,
  offerCost: 146000,
  validContactRate: customers.filter((c) => c.contactValid).length / TOTAL_CUSTOMERS,
  duplicateRate: customers.filter((c) => c.duplicate).length / TOTAL_CUSTOMERS,
  ownershipPending: customers.filter((c) => c.seg === 'ownership' && !c.contactValid).length,
}

// ============================================================
// Time series (12 months) — deterministic
// ============================================================
const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug']
export const monthlyTrend = MONTHS.map((m, i) => {
  const ramp = i / 11
  return {
    month: m,
    recovered: Math.round(18000 + i * 4200 + Math.sin(i) * 3600),
    atRisk: Math.round(3_050_000 - i * 22000 + Math.cos(i) * 40000),
    riskCustomers: Math.round(4300 - i * 34 + Math.sin(i * 1.3) * 120),
    booked: Math.round(210 + i * 26 + Math.sin(i) * 30),
    completed: Math.round(150 + i * 22 + Math.sin(i) * 22),
    roi: +(2.4 + ramp * 2.0 + Math.sin(i) * 0.25).toFixed(2),
    churn: +(0.176 - ramp * 0.072).toFixed(3),
    drift: +(0.02 + Math.abs(Math.sin(i * 0.9)) * 0.05).toFixed(3),
  }
})

// ============================================================
// Revenue leakage funnel
// ============================================================
export const leakageFunnel = [
  { stage: 'Service Opportunity', value: TOTAL_AT_RISK, note: 'Total revenue exposed' },
  { stage: 'Reachable Customers', value: 2_340_000, note: 'Valid contact + consent' },
  { stage: 'Targeted', value: 1_760_000, note: 'Eligible for campaign / NBA' },
  { stage: 'Recoverable', value: TOTAL_RECOVERABLE, note: 'Adjusted by recovery probability' },
  { stage: 'Recovered (to date)', value: KPI.recoveredRevenue, note: 'Realized service revenue' },
]

// ============================================================
// Leakage categories
// ============================================================
export const leakageCategories = [
  { cat: 'Lapsed / Dormant', atRisk: 980000, recoverable: 300000, customers: 3500 },
  { cat: 'Quality / Complaint failure', atRisk: 560000, recoverable: 230000, customers: 2000 },
  { cat: 'First paid service not converted', atRisk: 520000, recoverable: 290000, customers: 1200 },
  { cat: 'Medium-risk slippage', atRisk: 340000, recoverable: 150000, customers: 2000 },
  { cat: 'Post-warranty drop-off', atRisk: 160000, recoverable: 50000, customers: 5500 },
  { cat: 'Warranty onboarding gap', atRisk: 140000, recoverable: 55000, customers: 2500 },
  { cat: 'Data / ownership issues', atRisk: 100000, recoverable: 25000, customers: 1300 },
]

// ============================================================
// Opportunity backlog (prioritized)
// ============================================================
const actionBySeg = {
  warranty: 'Onboarding & Trust Building',
  firstpaid: '3Y/5Y Package Offer',
  healthy: 'Loyalty Engagement',
  medium: 'Preventive Reminder',
  lapsed: 'Win-back Campaign',
  quality: 'Goodwill Recovery',
  ownership: 'Data Validation',
}
export const opportunities = SEGMENTS.map((s, i) => {
  const net = s.recoverable - Math.round(s.recoverable * 0.16)
  return {
    id: 'OPP-' + (100 + i),
    name: s.name,
    segKey: s.key,
    customers: s.count,
    atRisk: s.atRisk,
    recoverable: s.recoverable,
    offerCost: Math.round(s.recoverable * 0.16),
    net,
    recoveryProb: s.recoverable / s.atRisk,
    urgency: s.riskMix.high > 0.5 ? 'High' : s.riskMix.high > 0.2 ? 'Medium' : 'Low',
    action: actionBySeg[s.key],
    priority: Math.round((net / 1000) * (0.5 + s.riskMix.high)),
  }
}).sort((a, b) => b.priority - a.priority)

// ============================================================
// Dealer benchmarking
// ============================================================
export const dealers = [
  { name: 'ABC Chevrolet', region: 'Central', customers: 18000, leakage: 2.80, recovery: 39.3, complaints: 1.4, repeatRepair: 6.1, csi: 88, rank: 2, self: true },
  { name: 'Metro Chevrolet', region: 'Central', customers: 21500, leakage: 2.42, recovery: 44.1, complaints: 1.1, repeatRepair: 5.2, csi: 91, rank: 1 },
  { name: 'Lakeside Motors', region: 'North', customers: 15200, leakage: 3.35, recovery: 33.8, complaints: 2.0, repeatRepair: 7.9, csi: 83, rank: 4 },
  { name: 'Summit Auto', region: 'West', customers: 12800, leakage: 3.10, recovery: 35.6, complaints: 1.7, repeatRepair: 7.1, csi: 85, rank: 3 },
  { name: 'Harbor Chevrolet', region: 'East', customers: 19400, leakage: 3.72, recovery: 30.2, complaints: 2.4, repeatRepair: 8.6, csi: 80, rank: 6 },
  { name: 'Pioneer Motors', region: 'West', customers: 9700, leakage: 3.55, recovery: 31.9, complaints: 2.1, repeatRepair: 8.0, csi: 82, rank: 5 },
]

// ============================================================
// Approval queue
// ============================================================
export const approvalQueue = [
  { id: 'CMP-4821', title: 'Lapsed / Dormant Win-back — Q3', type: 'Campaign', customers: 3500, expected: 300000, cost: 48000, urgency: 'High', requestedBy: 'Campaign Manager', age: '2h' },
  { id: 'CMP-4822', title: 'First Paid Service 3Y/5Y Package', type: 'Campaign', customers: 1200, expected: 290000, cost: 22000, urgency: 'High', requestedBy: 'Campaign Manager', age: '5h' },
  { id: 'GW-2210', title: 'Goodwill exception — repeat repair cluster', type: 'Goodwill', customers: 140, expected: 46000, cost: 10500, urgency: 'Medium', requestedBy: 'Service Manager', age: '1d' },
  { id: 'ESC-118', title: 'Service-quality escalation — delivery delays', type: 'Escalation', customers: 88, expected: 0, cost: 0, urgency: 'High', requestedBy: 'Service Manager', age: '3h' },
  { id: 'CMP-4825', title: 'Medium-Risk preventive soft offer', type: 'Campaign', customers: 2000, expected: 150000, cost: 19000, urgency: 'Medium', requestedBy: 'Campaign Manager', age: '1d' },
]

// ============================================================
// Priority alerts
// ============================================================
export const priorityAlerts = [
  { level: 'critical', title: 'High-risk customer surge', detail: '+312 customers moved into High risk this week (Lapsed & Quality segments).', metric: '+312', when: '2h ago' },
  { level: 'warning', title: 'Complaint spike — Delivery/Wait time', detail: 'Complaint volume up 28% vs 30-day baseline. 88 open cases.', metric: '+28%', when: '5h ago' },
  { level: 'serious', title: 'Repeat repair cluster — Silverado 1500', detail: 'Repeat repair rate 11.2% on 2021–2022 Silverado brake jobs.', metric: '11.2%', when: '1d ago' },
  { level: 'good', title: 'Win-back campaign converting', detail: 'Lapsed win-back booked 214 appointments, $186K recovered so far.', metric: '$186K', when: '1d ago' },
]

// ============================================================
// Risk model — top features (SHAP-style)
// ============================================================
export const riskFeatures = [
  { feature: 'Days since last service', impact: 0.28, dir: 'up' },
  { feature: 'Warranty expired', impact: 0.19, dir: 'up' },
  { feature: 'Open complaint / detractor NPS', impact: 0.16, dir: 'up' },
  { feature: 'Repeat repair on same issue', impact: 0.13, dir: 'up' },
  { feature: 'Declining visit frequency', impact: 0.11, dir: 'up' },
  { feature: 'No package purchased', impact: 0.07, dir: 'up' },
  { feature: 'Active loyalty engagement', impact: 0.09, dir: 'down' },
  { feature: 'Recent positive CSI', impact: 0.06, dir: 'down' },
]

// ============================================================
// Driver analysis — root causes (Pareto)
// ============================================================
export const drivers = [
  { driver: 'No visit > 18 months (lapse)', atRisk: 690000, customers: 2820, category: 'Customer behavior' },
  { driver: 'Repeat repair / comeback', atRisk: 452000, customers: 1180, category: 'Service quality' },
  { driver: 'Delivery / wait-time complaints', atRisk: 318000, customers: 940, category: 'Process' },
  { driver: 'First paid service not converted', atRisk: 286000, customers: 760, category: 'Sales process' },
  { driver: 'Price sensitivity / transparency', atRisk: 214000, customers: 1120, category: 'Customer behavior' },
  { driver: 'Poor advisor communication', atRisk: 148000, customers: 610, category: 'Process' },
  { driver: 'Ownership / data errors', atRisk: 92000, customers: 880, category: 'Data' },
]

// ============================================================
// Complaint themes (cloud)
// ============================================================
export const complaintThemes = [
  { theme: 'Long wait time', count: 284 }, { theme: 'Repeat repair', count: 231 },
  { theme: 'Price too high', count: 198 }, { theme: 'Delivery delay', count: 176 },
  { theme: 'Advisor follow-up', count: 142 }, { theme: 'Loaner car', count: 96 },
  { theme: 'Diagnosis unclear', count: 88 }, { theme: 'Rework needed', count: 74 },
  { theme: 'Billing dispute', count: 61 }, { theme: 'Parts availability', count: 58 },
  { theme: 'Cleanliness', count: 39 }, { theme: 'Appointment slots', count: 47 },
]

// ============================================================
// Repeat-repair heatmap (model x issue)
// ============================================================
export const heatModels = ['Silverado 1500', 'Equinox', 'Tahoe', 'Traverse', 'Malibu']
export const heatIssues = ['Brakes', 'Electrical', 'Engine', 'HVAC', 'Transmission', 'Suspension']
export const repeatHeatmap = heatModels.map((m, mi) =>
  heatIssues.map((iss, ii) => {
    const base = ((mi * 7 + ii * 13 + 3) % 12) + (m === 'Silverado 1500' && iss === 'Brakes' ? 8 : 0)
    return { model: m, issue: iss, rate: +(base + (mi + ii) * 0.4).toFixed(1) }
  })
).flat()

// ============================================================
// Dealer action board (Kanban)
// ============================================================
export const dealerActions = [
  { id: 'DA-01', title: 'Silverado brake repeat-repair audit', owner: 'Tech Lead — M. Torres', due: '2026-08-12', status: 'In Progress', impact: 452000, priority: 'High' },
  { id: 'DA-02', title: 'Delivery / wait-time process fix', owner: 'Ops — S. Allen', due: '2026-08-18', status: 'In Progress', impact: 318000, priority: 'High' },
  { id: 'DA-03', title: 'Advisor communication training', owner: 'Service Mgr — K. Young', due: '2026-08-25', status: 'Open', impact: 148000, priority: 'Medium' },
  { id: 'DA-04', title: 'First-paid conversion playbook', owner: 'Sales — D. Lee', due: '2026-08-30', status: 'Open', impact: 286000, priority: 'Medium' },
  { id: 'DA-05', title: 'Loaner car availability review', owner: 'Ops — S. Allen', due: '2026-08-09', status: 'Blocked', impact: 62000, priority: 'Low' },
  { id: 'DA-06', title: 'Detractor NPS 24h callback SLA', owner: 'Service Mgr — K. Young', due: '2026-07-28', status: 'Done', impact: 96000, priority: 'High' },
  { id: 'DA-07', title: 'Duplicate profile cleanse batch', owner: 'Data Steward — J. Perez', due: '2026-07-30', status: 'Done', impact: 92000, priority: 'Low' },
]
export const kanbanColumns = ['Open', 'In Progress', 'Blocked', 'Done']

// ============================================================
// NBA recommendation queue (customer-level sample)
// ============================================================
const nbaPool = customers
  .filter((c) => c.tier !== 'Low' && c.seg !== 'ownership' && c.consent)
  .sort((a, b) => b.recoverable - a.recoverable)
  .slice(0, 60)
export const nbaQueue = nbaPool.map((c) => ({
  id: c.id, name: c.name, seg: c.seg, vehicle: c.vehicle, offer: c.offer,
  channel: c.channel === 'None' ? 'Phone' : c.channel, tier: c.tier,
  expected: c.recoverable, cost: Math.round(c.recoverable * 0.16), score: c.score,
  timing: c.tier === 'High' ? 'Within 48h' : 'This week',
  status: 'Pending',
}))

// ---- offer library ----
export const offerLibrary = [
  { name: '3-Year Service Package', type: 'Package', cost: '$180 avg', use: 'First paid service conversion', active: true },
  { name: '5-Year Service Package', type: 'Package', cost: '$310 avg', use: 'First paid / healthy upsell', active: true },
  { name: 'Win-back: Free Health Check', type: 'Win-back', cost: '$0 (labor)', use: 'Lapsed / dormant', active: true },
  { name: 'Goodwill Coupon $75', type: 'Goodwill', cost: '$75', use: 'Quality / complaint recovery', active: true },
  { name: 'Free Multi-point Inspection', type: 'Goodwill', cost: '$0 (labor)', use: 'Quality / medium risk', active: true },
  { name: 'Loyalty Points 2x', type: 'Loyalty', cost: 'Points', use: 'Healthy retention', active: true },
  { name: '15% Preventive Service', type: 'Discount', cost: '15%', use: 'Medium-risk soft offer', active: false },
  { name: 'Pickup & Drop Service', type: 'Convenience', cost: '$35', use: 'Lapsed re-engagement', active: true },
]

// ---- channel mix ----
export const channelMix = (() => {
  const m = { SMS: 0, Email: 0, WhatsApp: 0, Phone: 0, None: 0 }
  customers.forEach((c) => { m[c.channel]++ })
  return [
    { name: 'SMS', value: m.SMS, color: '#2a78d6' },
    { name: 'Email', value: m.Email, color: '#1baf7a' },
    { name: 'WhatsApp', value: m.WhatsApp, color: '#eda100' },
    { name: 'Phone', value: m.Phone, color: '#4a3aa7' },
    { name: 'Unreachable', value: m.None, color: '#898781' },
  ]
})()

// ============================================================
// Campaign performance
// ============================================================
export const campaigns = [
  { id: 'CMP-4711', name: 'Lapsed Win-back Q3', segKey: 'lapsed', targeted: 3500, reached: 3010, booked: 214, completed: 168, recovered: 186000, cost: 42000, status: 'Active' },
  { id: 'CMP-4712', name: 'First Paid 3Y Package', segKey: 'firstpaid', targeted: 1200, reached: 1140, booked: 268, completed: 231, recovered: 214000, cost: 21000, status: 'Active' },
  { id: 'CMP-4708', name: 'Quality Goodwill Recovery', segKey: 'quality', targeted: 900, reached: 812, booked: 176, completed: 149, recovered: 132000, cost: 18500, status: 'Active' },
  { id: 'CMP-4705', name: 'Medium-Risk Preventive', segKey: 'medium', targeted: 2000, reached: 1760, booked: 142, completed: 118, recovered: 62000, cost: 14000, status: 'Completed' },
  { id: 'CMP-4699', name: 'Healthy Loyalty Seasonal', segKey: 'healthy', targeted: 2400, reached: 2280, booked: 96, completed: 92, recovered: 18000, cost: 6500, status: 'Completed' },
]
export const campaignTotals = campaigns.reduce(
  (a, c) => {
    a.targeted += c.targeted; a.reached += c.reached; a.booked += c.booked
    a.completed += c.completed; a.recovered += c.recovered; a.cost += c.cost
    return a
  }, { targeted: 0, reached: 0, booked: 0, completed: 0, recovered: 0, cost: 0 }
)

// ---- approval funnel ----
export const approvalFunnel = [
  { stage: 'Drafted', value: 24 },
  { stage: 'Approved', value: 18 },
  { stage: 'Launched', value: 15 },
  { stage: 'Completed', value: 11 },
]

// ---- offer mix (recommended) ----
export const offerMix = [
  { name: 'Win-back Check', value: 3500, color: '#eb6834' },
  { name: '3Y/5Y Package', value: 1200, color: '#1baf7a' },
  { name: 'Goodwill Coupon', value: 2000, color: '#e34948' },
  { name: 'Preventive Offer', value: 2000, color: '#eda100' },
  { name: 'Loyalty', value: 5500, color: '#008300' },
]

// ============================================================
// Control vs treatment lift
// ============================================================
export const controlVsTreatment = [
  { metric: 'Retention rate', control: 71, treatment: 79.6 },
  { metric: 'Repeat service', control: 44, treatment: 58 },
  { metric: 'Avg RO value', control: 386, treatment: 421 },
  { metric: 'NPS', control: 41, treatment: 54 },
]

// ============================================================
// Model monitoring
// ============================================================
export const modelMetrics = {
  auc: 0.87, precision: 0.79, recall: 0.74, coverage: 0.983, confidence: 0.86,
  lastTrained: '2026-07-15', nextRetrain: '2026-08-15', driftStatus: 'Healthy',
}

// ---- root cause reduction (before/after) ----
export const rootCauseReduction = MONTHS.map((m, i) => ({
  month: m,
  repeatRepair: +(9.4 - i * 0.28).toFixed(1),
  complaints: +(3.1 - i * 0.14).toFixed(1),
}))

// ============================================================
// Data quality — coverage waterfall
// ============================================================
export const coverageWaterfall = [
  { stage: 'Raw DMS records', value: 21400 },
  { stage: 'After dedupe', value: 19850 },
  { stage: 'Eligible (active)', value: 18600 },
  { stage: 'Managed customers', value: 18000 },
]

// ---- segment movement (sankey) ----
export const segmentMovement = {
  nodes: [
    { name: 'Warranty / Free' }, { name: 'First Paid' }, { name: 'Healthy' },
    { name: 'Medium Risk' }, { name: 'Lapsed' }, { name: 'Recovered' },
  ],
  links: [
    { source: 0, target: 1, value: 620 },
    { source: 1, target: 2, value: 480 },
    { source: 2, target: 3, value: 540 },
    { source: 3, target: 4, value: 610 },
    { source: 4, target: 5, value: 168 },
    { source: 3, target: 2, value: 220 },
    { source: 1, target: 4, value: 190 },
  ],
}

// ---- data quality issues ----
export const dataQualityIssues = [
  { issue: 'Ownership change unverified', count: 540, severity: 'serious' },
  { issue: 'Duplicate profile suspected', count: customers.filter((c) => c.duplicate).length, severity: 'warning' },
  { issue: 'Invalid / missing contact', count: customers.filter((c) => !c.contactValid).length, severity: 'serious' },
  { issue: 'Missing service history', count: 312, severity: 'warning' },
  { issue: 'Consent not captured', count: customers.filter((c) => !c.consent).length, severity: 'critical' },
]

// ============================================================
// Financial assumptions (default, editable in Tab 3)
// ============================================================
export const defaultAssumptions = {
  avgRoValue: 386,
  visitFrequency: 1.8,
  offerCostPct: 16,
  recoveryProbability: 39,
  campaignCostPerCustomer: 4.2,
}

// ============================================================
// User roles
// ============================================================
export const roles = [
  { role: 'Executive / Dealer Principal', resp: 'Reviews revenue risk, recovery, benchmark, and critical approvals.', actions: 'Approve campaigns, escalate issues, export summary' },
  { role: 'Service Manager', resp: 'Manages service-quality issues and corrective actions.', actions: 'Assign root-cause owner, approve goodwill, monitor repeat repairs' },
  { role: 'Campaign Manager', resp: 'Builds and launches campaigns from approved opportunities.', actions: 'Create campaign, select offer/channel, launch, monitor' },
  { role: 'Advisor', resp: 'Executes high-touch callbacks and service recovery.', actions: 'Call customer, book appointment, update task outcome' },
  { role: 'Analyst / Data Steward', resp: 'Validates segmentation, data quality, and profiles.', actions: 'Reclassify segment, merge duplicate, export lists' },
  { role: 'Data Science / Admin', resp: 'Maintains risk models, monitoring, and learning loops.', actions: 'Monitor drift, trigger retraining, update thresholds' },
]

// ---- global filter option sets ----
export const dealerOptions = ['ABC Chevrolet', 'Metro Chevrolet', 'Lakeside Motors', 'Summit Auto', 'Harbor Chevrolet', 'All Dealers']
export const regionOptions = ['All Regions', 'Central', 'North', 'South', 'East', 'West']
export const dateRangeOptions = ['Last 30 days', 'Last 60 days', 'Last 90 days', 'MTD', 'QTD', 'YTD', 'Custom']

export const segColor = (key) => (seg(key) ? seg(key).hex : '#898781')
export const segName = (key) => (seg(key) ? seg(key).name : key)
export const segShort = (key) => (seg(key) ? seg(key).short : key)
