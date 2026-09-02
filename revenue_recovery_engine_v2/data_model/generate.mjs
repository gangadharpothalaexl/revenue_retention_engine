// ============================================================
// Revenue Retention Engine — Mock data model generator
// Outputs CSVs: reference / network / flagship / derived
// Deterministic. Flagship dealer = ABC Chevrolet, 18,000 customers.
// ============================================================
import fs from 'fs'
import path from 'path'
import {
  STAGES, ROOT_CAUSES, TREATMENTS, PLAYBOOKS, SEGMENTS, SERVICE_CATEGORIES,
  CHANNELS, EVENT_TYPES, POWERTRAINS, OWNERSHIP_STATUSES, METRICS, STUDIES, STAGE_MIX,
} from './lib/reference.mjs'

// ---------- RNG ----------
function mulberry32(seed) {
  let a = seed >>> 0
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const rand = mulberry32(20260811)
const rng = (a, b) => a + rand() * (b - a)
const rint = (a, b) => Math.floor(rng(a, b + 1))
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const chance = (p) => rand() < p
const pickw = (items) => { const T = items.reduce((s, i) => s + i.w, 0); let r = rand() * T; for (const it of items) { r -= it.w; if (r <= 0) return it.v } return items[items.length - 1].v }
const pad = (n, w) => String(n).padStart(w, '0')
const round2 = (n) => Math.round(n * 100) / 100

// ---------- Dates ----------
const TODAY = new Date(2026, 7, 11) // 2026-08-11
const dayMs = 86400000
const dateStr = (d) => d.toISOString().slice(0, 10)
const daysAgo = (n) => dateStr(new Date(TODAY.getTime() - n * dayMs))
const tsAgo = (n) => new Date(TODAY.getTime() - n * dayMs).toISOString().slice(0, 19) + 'Z'

// ---------- CSV writer ----------
const ROOT = path.resolve('data_model/csv')
function esc(v) {
  if (v === null || v === undefined) return ''
  const s = String(v)
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
const counts = {}
function writeCsv(sub, name, rows) {
  const dir = path.join(ROOT, sub)
  fs.mkdirSync(dir, { recursive: true })
  if (!rows.length) { fs.writeFileSync(path.join(dir, name + '.csv'), ''); counts[name] = 0; return }
  const cols = Object.keys(rows[0])
  const out = [cols.join(',')]
  for (const r of rows) out.push(cols.map((c) => esc(r[c])).join(','))
  fs.writeFileSync(path.join(dir, name + '.csv'), out.join('\n'))
  counts[name] = rows.length
  console.log('  ', sub + '/' + name + '.csv', rows.length, 'rows')
}

// ============================================================
// 1) REFERENCE TABLES
// ============================================================
console.log('Reference tables...')
writeCsv('reference', 'dim_stage', STAGES)
writeCsv('reference', 'dim_root_cause', ROOT_CAUSES)
writeCsv('reference', 'dim_treatment', TREATMENTS)
writeCsv('reference', 'dim_journey_playbook', PLAYBOOKS)
writeCsv('reference', 'dim_segment', SEGMENTS)
writeCsv('reference', 'dim_service_category', SERVICE_CATEGORIES)
writeCsv('reference', 'dim_channel', CHANNELS)
writeCsv('reference', 'dim_event_type', EVENT_TYPES)
writeCsv('reference', 'dim_powertrain', POWERTRAINS)
writeCsv('reference', 'dim_ownership_status', OWNERSHIP_STATUSES)
writeCsv('reference', 'dim_metric', METRICS)
writeCsv('reference', 'dim_study', STUDIES)

const segById = Object.fromEntries(SEGMENTS.map((s) => [s.segment_id, s]))
const segsByStage = Object.fromEntries(STAGES.map((s) => [s.stage_id, SEGMENTS.filter((x) => x.stage_id === s.stage_id)]))
const rcCat = Object.fromEntries(ROOT_CAUSES.map((r) => [r.root_cause_id, r.category]))

// ============================================================
// 2) OEM NETWORK
// ============================================================
console.log('Network tables...')
const OEM = { oem_id: 'OEM01', oem_name: 'Chevrolet', parent_group: 'General Motors', hq_state: 'MI', brand_tier: 'Mass market' }
writeCsv('network', 'dim_oem', [OEM])

const REGIONS = [
  { region_id: 'RGN_NE', region_name: 'Northeast', states: 'NY;MA;PA;NJ;CT;ME;NH;RI;VT' },
  { region_id: 'RGN_SE', region_name: 'Southeast', states: 'FL;GA;NC;SC;VA;TN;AL;MS;KY' },
  { region_id: 'RGN_MW', region_name: 'Midwest', states: 'IL;OH;MI;IN;WI;MN;MO;IA;KS' },
  { region_id: 'RGN_SW', region_name: 'Southwest', states: 'TX;AZ;NM;OK' },
  { region_id: 'RGN_W', region_name: 'West', states: 'CA;WA;OR;CO;NV;UT;ID' },
]
writeCsv('network', 'dim_region', REGIONS)

const CITY_BY_STATE = {
  NY: 'Albany', MA: 'Worcester', PA: 'Allentown', NJ: 'Edison', IL: 'Springfield', OH: 'Columbus', MI: 'Lansing', IN: 'Fort Wayne',
  WI: 'Madison', MN: 'Rochester', FL: 'Orlando', GA: 'Athens', NC: 'Durham', SC: 'Greenville', VA: 'Richmond', TN: 'Knoxville',
  TX: 'Arlington', AZ: 'Mesa', NM: 'Las Cruces', OK: 'Tulsa', CA: 'Riverside', WA: 'Tacoma', OR: 'Salem', CO: 'Aurora', NV: 'Reno', UT: 'Provo',
}
const DEALER_ADJ = ['Summit', 'Lakeside', 'Harbor', 'Pioneer', 'Metro', 'Valley', 'Grand', 'Liberty', 'Capital', 'Riverfront', 'Highland', 'Prairie', 'Coastal', 'Cascade', 'Sunbelt', 'Heartland', 'Gateway', 'Frontier', 'Evergreen', 'Desert']
const regionStates = { RGN_NE: ['NY', 'MA', 'PA', 'NJ'], RGN_SE: ['FL', 'GA', 'NC', 'SC', 'VA', 'TN'], RGN_MW: ['IL', 'OH', 'MI', 'IN', 'WI', 'MN'], RGN_SW: ['TX', 'AZ', 'NM', 'OK'], RGN_W: ['CA', 'WA', 'OR', 'CO', 'NV', 'UT'] }

const FLAGSHIP_ID = 'D001'
const dealers = []
dealers.push({
  dealer_id: FLAGSHIP_ID, dealer_name: 'ABC Chevrolet', oem_id: 'OEM01', region_id: 'RGN_MW', state: 'IL', city: 'Springfield',
  dma: 'Springfield-Decatur IL', size_tier: 'Large', customer_count: 18000, service_bays: 28, advisor_count: 12,
  mobile_service: true, ev_certified: true, open_year: 2004, is_flagship: true,
})
for (let i = 2; i <= 40; i++) {
  const region = pick(REGIONS)
  const st = pick(regionStates[region.region_id])
  const cc = rint(8000, 32000)
  const tier = cc > 24000 ? 'Large' : cc > 15000 ? 'Medium' : 'Small'
  dealers.push({
    dealer_id: 'D' + pad(i, 3), dealer_name: `${pick(DEALER_ADJ)} Chevrolet`, oem_id: 'OEM01', region_id: region.region_id,
    state: st, city: CITY_BY_STATE[st] || 'Central City', dma: `${CITY_BY_STATE[st] || 'Central'} ${st}`,
    size_tier: tier, customer_count: cc, service_bays: Math.round(cc / 900), advisor_count: Math.round(cc / 1500),
    mobile_service: chance(0.55), ev_certified: chance(0.6), open_year: rint(1998, 2020), is_flagship: false,
  })
}
// dedupe dealer names by appending city
const nameSeen = {}
for (const d of dealers) { if (nameSeen[d.dealer_name]) d.dealer_name = `${d.dealer_name.split(' ')[0]} Chevrolet of ${d.city}`; nameSeen[d.dealer_name] = true }
writeCsv('network', 'dim_dealer', dealers)

// dealer-level retention KPI rollup (network-wide OEM analysis)
const dealerKpi = dealers.map((d) => {
  const fsc = round2(rng(0.58, 0.82))
  const nsr = round2(rng(0.55, 0.78))
  const dorm = round2(rng(0.14, 0.30))
  const atRiskRev = Math.round(d.customer_count * rng(120, 190))
  const recoverable = Math.round(atRiskRev * rng(0.34, 0.46))
  const recovered = Math.round(recoverable * rng(0.42, 0.66))
  return {
    dealer_id: d.dealer_id, period: '2026-Q3', customer_count: d.customer_count,
    first_service_conversion: fsc, next_service_retention: nsr, dormancy_rate: dorm,
    declined_work_recovery: round2(rng(0.18, 0.34)), reopened_repair_recovery: round2(rng(0.40, 0.62)),
    provider_migration_rate: round2(rng(0.10, 0.24)), winback_rate: round2(rng(0.08, 0.18)),
    incremental_retention: round2(rng(0.04, 0.11)),
    fixed_first_time_rate: round2(rng(0.84, 0.93)), csi: rint(80, 92), nps: rint(28, 62),
    revenue_at_risk_usd: atRiskRev, recoverable_revenue_usd: recoverable, recovered_revenue_usd: recovered,
    campaign_roi: round2(recovered / (recoverable * 0.16 + d.customer_count * 3)),
  }
})
writeCsv('network', 'fact_dealer_retention_kpi', dealerKpi)

// ============================================================
// 3) FLAGSHIP DEALER — SOURCE / TRANSACTIONAL
// ============================================================
console.log('Flagship source data (18,000 customers)...')
const N = 18000

// advisors
const ADV_NAMES = ['M. Torres', 'S. Allen', 'K. Young', 'D. Lee', 'J. Perez', 'A. Osei', 'R. Kelly', 'N. Reed', 'T. Nakamura', 'L. Flores', 'B. Ahmed', 'C. Walsh']
const advisors = ADV_NAMES.map((nm, i) => ({
  advisor_id: 'ADV' + pad(i + 1, 2), dealer_id: FLAGSHIP_ID, advisor_name: nm, team: 'Team ' + String.fromCharCode(65 + (i % 5)),
  tenure_years: rint(1, 18), ftf_rate: round2(rng(0.79, 0.94)),
}))
writeCsv('flagship', 'advisor', advisors)

// names / vehicles
const FIRST = ['James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Chris', 'Karen', 'Daniel', 'Nancy', 'Matthew', 'Lisa', 'Anthony', 'Betty', 'Mark', 'Sandra', 'Kevin', 'Ashley', 'Steven', 'Emily', 'Brian', 'Donna', 'Andrew', 'Michelle']
const LAST = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Clark', 'Lewis', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill']
const ICE_MODELS = ['Silverado 1500', 'Equinox', 'Malibu', 'Tahoe', 'Trax', 'Traverse', 'Colorado', 'Suburban', 'Camaro']
const EV_MODELS = ['Bolt EV', 'Bolt EUV', 'Blazer EV', 'Equinox EV', 'Silverado EV']
const CITIES = ['Springfield', 'Chatham', 'Rochester', 'Sherman', 'Riverton', 'Auburn', 'Jerome', 'Leland Grove']

function vin() { const c = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'; let s = '1GC'; for (let i = 0; i < 14; i++) s += c[Math.floor(rand() * c.length)]; return s }

// assign stage/segment per customer
function assignStage() { return pickw(Object.entries(STAGE_MIX).map(([v, w]) => ({ v, w }))) }

const customers = []
const vehicles = []
const repairOrders = []
const appointments = []
const surveys = []
const complaints = []
const communications = []
const events = []
const features = []
const scores = []

let vId = 0, roId = 0, apId = 0, svId = 0, cpId = 0, cmId = 0, evId = 0

for (let i = 1; i <= N; i++) {
  const cid = 'CUST' + pad(i, 6)
  const stage = assignStage()
  const seg = pick(segsByStage[stage])
  const fn = pick(FIRST), ln = pick(LAST)
  const prefCh = pickw([{ v: 'SMS', w: 3.2 }, { v: 'Email', w: 2.6 }, { v: 'Phone', w: 1.2 }, { v: 'WhatsApp', w: 1.0 }])
  const consentService = chance(0.95)
  const consentMktg = chance(0.78)
  const suppression = seg.stage_id === 'ST2' && seg.segment_id === 'SEG13' ? chance(0.5) : chance(0.05)
  const isEV = seg.root_cause_id === 'RC_EV' || chance(0.12)

  // ---- customer ----
  customers.push({
    customer_id: cid, household_id: 'HH' + pad(Math.ceil(i / 1.15), 6), dealer_id: FLAGSHIP_ID,
    first_name: fn, last_name: ln, email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.com`,
    phone: `+1217${pad(rint(2000000, 9999999), 7)}`, city: pick(CITIES), state: 'IL', zip: pad(rint(62701, 62799), 5),
    preferred_channel: prefCh, preferred_service_location: chance(0.9) ? 'ABC Chevrolet' : 'Mobile service',
    consent_service: consentService, consent_marketing: consentMktg, contact_cap_per_month: rint(2, 6),
    suppression_flag: suppression, suppression_reason: suppression ? (seg.segment_id === 'SEG13' ? 'Open complaint' : pick(['Opt-out', 'Recent contact', 'Ownership unverified'])) : '',
    created_date: daysAgo(rint(60, 2600)),
  })

  // ---- vehicle(s) ----
  const nVeh = chance(0.1) ? 2 : 1
  const custVehicles = []
  for (let v = 0; v < nVeh; v++) {
    vId++
    const pt = isEV && v === 0 ? (chance(0.8) ? 'PT_BEV' : 'PT_PHEV') : pickw([{ v: 'PT_ICE', w: 7.5 }, { v: 'PT_HYB', w: 1.2 }, { v: 'PT_PHEV', w: 0.5 }, { v: 'PT_BEV', w: 1.0 }])
    const evVeh = pt === 'PT_BEV' || pt === 'PT_PHEV'
    const model = evVeh ? pick(EV_MODELS) : pick(ICE_MODELS)
    // delivery/age by stage
    let ageYears
    if (stage === 'ST1') ageYears = round2(rng(0.05, 1.1))
    else if (stage === 'ST2') ageYears = round2(rng(1.2, 5))
    else if (stage === 'ST3') ageYears = round2(rng(2.5, 9))
    else ageYears = round2(rng(3, 10))
    const deliveryDays = Math.round(ageYears * 365)
    const modelYear = 2026 - Math.floor(ageYears)
    const mileage = Math.round(ageYears * rng(9000, 16000))
    const warrantyEndDays = deliveryDays - Math.round(3 * 365) // 3yr basic
    const warrantyStatus = warrantyEndDays < -60 ? 'In warranty' : warrantyEndDays < 90 ? 'Expiring' : 'Expired'
    const purchaseType = chance(0.7) ? 'New' : chance(0.6) ? 'Used' : 'Lease'
    const ownershipStatus = stage === 'ST3' && chance(0.12) ? (chance(0.5) ? 'OS_SOLD' : 'OS_TRANSFER') : purchaseType === 'Lease' ? 'OS_LEASE' : 'OS_ACTIVE'
    const compMaint = stage === 'ST1' && chance(0.7)
    const veh = {
      vehicle_id: 'VEH' + pad(vId, 6), customer_id: cid, dealer_id: FLAGSHIP_ID, vin: vin(),
      make: 'Chevrolet', model, model_year: modelYear, powertrain_id: pt,
      purchase_type: purchaseType, delivery_date: daysAgo(deliveryDays), vehicle_age_years: ageYears, mileage,
      warranty_status: warrantyStatus, warranty_end_date: daysAgo(warrantyEndDays > 0 ? warrantyEndDays : 0) ,
      complimentary_maint_plan: compMaint, comp_maint_visits_remaining: compMaint ? rint(1, 4) : 0,
      expected_maint_interval_days: evVeh ? 365 : 180,
      next_expected_service_date: daysAgo(-rint(-120, 200)), ownership_status_id: ownershipStatus,
      is_ev: evVeh,
    }
    vehicles.push(veh); custVehicles.push({ ...veh, deliveryDays })
    events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: veh.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_DELIVERED', event_ts: tsAgo(deliveryDays), ro_id: '', appt_id: '', attributes: `model=${model};pt=${pt}` })
    if (deliveryDays > (evVeh ? 365 : 180)) events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: veh.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_FIRST_DUE', event_ts: tsAgo(deliveryDays - (evVeh ? 365 : 180)), ro_id: '', appt_id: '', attributes: '' })
  }
  const primary = custVehicles[0]

  // ---- repair orders ----
  let roCount
  if (stage === 'ST1') roCount = rint(0, 2)
  else if (stage === 'ST2') roCount = rint(3, 9)
  else if (stage === 'ST3') roCount = rint(2, 7)
  else roCount = rint(3, 8)
  let lastDealerRoDays = null
  let declinedCount = 0, reopenedCount = 0, partsDelayCount = 0, dealerSpend12 = 0, dealerFreq12 = 0, waitSum = 0, waitN = 0, ftfHits = 0
  const migrator = ['SEG17', 'SEG18', 'SEG19'].includes(seg.segment_id)
  for (let r = 0; r < roCount; r++) {
    roId++
    const roDaysAgo = stage === 'ST3'
      ? Math.round(rng(240, primary.deliveryDays)) // older visits, big recency gap
      : Math.round(rng(20, Math.max(40, primary.deliveryDays)))
    const sc = pickw(SERVICE_CATEGORIES.map((s) => ({ v: s, w: s.service_category_id === 'SC01' ? 4 : s.service_category_id === 'SC02' ? 2 : 1 })))
    // provider: dormant/migrators sometimes serviced elsewhere
    const provider = migrator && chance(0.5) ? pick(['Quick-lube chain', 'Tire chain', 'Independent shop', 'Mobile competitor'])
      : stage === 'ST3' && chance(0.25) ? pick(['Independent shop', 'Quick-lube chain']) : 'Dealer'
    const isDealer = provider === 'Dealer'
    const parts = Math.round(sc.avg_parts_usd * rng(0.6, 1.5))
    const labor = Math.round(sc.avg_labor_usd * rng(0.7, 1.4))
    const recommended = chance(0.4)
    const declined = recommended && (seg.segment_id === 'SEG11' || seg.segment_id === 'SEG27' ? chance(0.8) : chance(0.2))
    if (declined) declinedCount++
    const ftf = seg.segment_id === 'SEG13' ? chance(0.55) : chance(0.94)
    const reopened = !ftf && chance(0.6)
    if (reopened) reopenedCount++
    const adv = pick(advisors)
    const ro = {
      ro_id: 'RO' + pad(roId, 7), vehicle_id: primary.vehicle_id, customer_id: cid, dealer_id: FLAGSHIP_ID,
      ro_date: daysAgo(roDaysAgo), service_category_id: sc.service_category_id, provider,
      parts_amount_usd: sc.service_category_id === 'SC09' ? 0 : parts, labor_amount_usd: sc.service_category_id === 'SC09' ? 0 : labor,
      total_spend_usd: sc.service_category_id === 'SC09' ? 0 : parts + labor, advisor_id: isDealer ? adv.advisor_id : '',
      recall_flag: sc.service_category_id === 'SC09', recommended_work_flag: recommended,
      recommended_work_desc: recommended ? pick(['Brake pads', 'Cabin filter', 'Battery service', 'Alignment', 'Coolant flush']) : '',
      declined_work_flag: declined, declined_reason: declined ? pick(['Price', 'Wanted second opinion', 'Deferred', 'No urgency shown']) : '',
      fixed_first_time_flag: ftf,
    }
    repairOrders.push(ro)
    if (isDealer) { lastDealerRoDays = lastDealerRoDays === null ? roDaysAgo : Math.min(lastDealerRoDays, roDaysAgo); if (roDaysAgo <= 365) { dealerSpend12 += ro.total_spend_usd; dealerFreq12++ } ; if (ftf) ftfHits++ }
    events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_RO_DONE', event_ts: tsAgo(roDaysAgo), ro_id: ro.ro_id, appt_id: '', attributes: `provider=${provider};spend=${ro.total_spend_usd}` })
    if (declined) events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_DECLINED', event_ts: tsAgo(roDaysAgo), ro_id: ro.ro_id, appt_id: '', attributes: `reason=${ro.declined_reason}` })
    if (reopened) events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_REOPENED', event_ts: tsAgo(Math.max(0, roDaysAgo - rint(3, 28))), ro_id: ro.ro_id, appt_id: '', attributes: '' })

    // ---- appointment for dealer ROs ----
    if (isDealer) {
      apId++
      const leadTime = seg.segment_id === 'SEG07' ? rint(18, 32) : rint(1, 12)
      const waitMin = seg.segment_id === 'SEG07' ? rint(35, 120) : rint(5, 45)
      const partsDelay = seg.segment_id === 'SEG12' ? chance(0.8) : chance(0.08)
      if (partsDelay) partsDelayCount++
      waitSum += waitMin; waitN++
      const ap = {
        appt_id: 'APPT' + pad(apId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, ro_id: ro.ro_id,
        requested_date: daysAgo(roDaysAgo + leadTime), earliest_offered_date: daysAgo(roDaysAgo + Math.max(0, leadTime - rint(0, 4))),
        appt_date: daysAgo(roDaysAgo), lead_time_days: leadTime, wait_time_min: waitMin,
        completion_time_hours: round2(rng(0.6, 6)), status_channel: pick(['SMS', 'Email', 'Phone', 'App push']),
        parts_delay_flag: partsDelay, appt_status: 'Completed', mobile_service_flag: seg.segment_id === 'SEG26' && chance(0.5),
      }
      appointments.push(ap)
      events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_BOOKED', event_ts: tsAgo(roDaysAgo + leadTime), ro_id: ro.ro_id, appt_id: ap.appt_id, attributes: `lead=${leadTime}` })
      if (leadTime >= 18) events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_APPT_DELAY', event_ts: tsAgo(roDaysAgo + leadTime), ro_id: ro.ro_id, appt_id: ap.appt_id, attributes: `lead=${leadTime}` })
      if (partsDelay) events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_PARTS_DELAY', event_ts: tsAgo(roDaysAgo), ro_id: ro.ro_id, appt_id: ap.appt_id, attributes: '' })

      // ---- survey (~45% of dealer ROs) ----
      if (chance(0.45)) {
        svId++
        const low = ['SEG09', 'SEG10', 'SEG13', 'SEG11'].includes(seg.segment_id)
        surveys.push({
          survey_id: 'SVY' + pad(svId, 7), customer_id: cid, ro_id: ro.ro_id, dealer_id: FLAGSHIP_ID, survey_date: daysAgo(Math.max(0, roDaysAgo - 2)),
          csi_score: low ? rint(58, 78) : rint(80, 98), nps_score: low ? rint(0, 6) : rint(7, 10),
          sentiment: low ? pick(['Negative', 'Mixed']) : pick(['Positive', 'Neutral']),
          price_fairness_score: seg.root_cause_id === 'RC_PRICE' ? rint(1, 3) : rint(3, 5),
          communication_score: seg.root_cause_id === 'RC_COMM' ? rint(1, 3) : rint(3, 5),
          convenience_score: seg.root_cause_id === 'RC_CONV' ? rint(1, 3) : rint(3, 5),
          comment_theme: seg.root_cause_id === 'RC_PRICE' ? 'Price too high' : seg.root_cause_id === 'RC_SCHED' ? 'Long wait time' : seg.root_cause_id === 'RC_QUAL' ? 'Repeat repair' : seg.root_cause_id === 'RC_COMM' ? 'Advisor follow-up' : 'General',
        })
      }
    }
  }

  // ---- complaint (quality/price/parts/comm segments) ----
  if (['RC_QUAL', 'RC_PRICE', 'RC_PARTS', 'RC_COMM'].includes(seg.root_cause_id) && chance(0.35)) {
    cpId++
    const createdDays = rint(20, 400)
    const resolved = chance(0.8)
    complaints.push({
      complaint_id: 'CMP' + pad(cpId, 6), customer_id: cid, dealer_id: FLAGSHIP_ID, ro_id: '',
      created_date: daysAgo(createdDays), resolved_date: resolved ? daysAgo(Math.max(0, createdDays - rint(1, 20))) : '',
      status: resolved ? 'Resolved' : 'Open', category: rcCat[seg.root_cause_id], severity: pick(['Low', 'Medium', 'High']),
      description: seg.example_customer, resolution: resolved ? pick(['Goodwill credit', 'Re-repair no charge', 'Manager callback', 'Explanation provided']) : '',
    })
    events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_COMPLAINT', event_ts: tsAgo(createdDays), ro_id: '', appt_id: '', attributes: `cat=${rcCat[seg.root_cause_id]}` })
    if (resolved) events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_COMPLAINT_RES', event_ts: tsAgo(Math.max(0, createdDays - 5)), ro_id: '', appt_id: '', attributes: '' })
  }

  // ---- overdue / ownership events ----
  if (stage === 'ST3') events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_OVERDUE', event_ts: tsAgo(rint(30, 240)), ro_id: '', appt_id: '', attributes: '' })
  if (primary.ownership_status_id === 'OS_SOLD' || primary.ownership_status_id === 'OS_TRANSFER') events.push({ event_id: 'EVT' + pad(++evId, 7), customer_id: cid, vehicle_id: primary.vehicle_id, dealer_id: FLAGSHIP_ID, event_type_id: 'EV_OWNERSHIP', event_ts: tsAgo(rint(10, 200)), ro_id: '', appt_id: '', attributes: `status=${primary.ownership_status_id}` })

  // ---- communications (retention outreach) ----
  const nComm = rint(2, 5)
  for (let c = 0; c < nComm; c++) {
    cmId++
    const ch = suppression ? 'None' : (prefCh === 'None' ? 'Phone' : prefCh)
    const delivered = ch !== 'None' && chance(0.93)
    const opened = delivered && chance(0.55)
    const clicked = opened && chance(0.4)
    const responded = clicked && chance(0.45)
    communications.push({
      comm_id: 'COMM' + pad(cmId, 7), customer_id: cid, dealer_id: FLAGSHIP_ID, sent_date: daysAgo(rint(1, 300)),
      channel: ch === 'None' ? 'Suppressed' : ch, treatment_id: seg.treatment_id, playbook_id: seg.playbook_id,
      message_type: segById[seg.segment_id].treatment_detail.slice(0, 40),
      delivered_flag: delivered, opened_flag: opened, clicked_flag: clicked, responded_flag: responded,
      suppression_applied: suppression,
    })
  }

  // ---- features ----
  const recency = lastDealerRoDays === null ? (primary.deliveryDays || 400) : lastDealerRoDays
  const dormancy = recency > 240
  const warrantyDaysRemaining = Math.max(0, Math.round(primary.deliveryDays ? (3 * 365 - primary.deliveryDays) : 0))
  const channelMatch = !suppression
  const priceComplaint = seg.root_cause_id === 'RC_PRICE'
  features.push({
    customer_id: cid, dealer_id: FLAGSHIP_ID, stage_id: stage, segment_id: seg.segment_id,
    recency_days: recency, frequency_12m: dealerFreq12, monetary_12m_usd: dealerSpend12,
    expected_service_gap_days: Math.max(0, recency - primary.expected_maint_interval_days),
    declined_work_count: declinedCount, reopened_repair_count: reopenedCount, parts_delay_count: partsDelayCount,
    avg_wait_time_min: waitN ? Math.round(waitSum / waitN) : 0, ftf_rate: dealerFreq12 ? round2(ftfHits / Math.max(1, dealerFreq12)) : 1,
    channel_match_flag: channelMatch, price_complaint_flag: priceComplaint,
    warranty_days_remaining: warrantyDaysRemaining, comp_maint_unused_flag: primary.complimentary_maint_plan && primary.comp_maint_visits_remaining > 0,
    ev_flag: isEV, dormancy_flag: dormancy,
  })

  // ---- retention score (derived engine output) ----
  const noise = rng(-0.08, 0.08)
  const risk = Math.min(0.98, Math.max(0.03, seg.base_risk + noise + (dormancy ? 0.06 : 0) + (reopenedCount ? 0.05 : 0)))
  const tier = risk >= 0.6 ? 'High' : risk >= 0.35 ? 'Medium' : 'Low'
  const elv = Math.round((primary.is_ev ? 14000 : 12398) * rng(0.5, 1.4)) // lifetime service value (study-grounded)
  const revAtRisk = Math.round(elv * risk * rng(0.25, 0.5))
  const recProb = round2(rng(0.28, 0.6) * (tier === 'High' ? 0.85 : 1))
  const recoverable = Math.round(revAtRisk * recProb)
  scores.push({
    customer_id: cid, dealer_id: FLAGSHIP_ID, score_date: daysAgo(1),
    stage_id: stage, segment_id: seg.segment_id, root_cause_id: seg.root_cause_id, reason_code: rcCat[seg.root_cause_id],
    recommended_treatment_id: seg.treatment_id, playbook_id: seg.playbook_id,
    retention_risk_score: Math.round(risk * 100), risk_tier: tier, churn_probability: round2(risk),
    reason_features: `recency=${recency}d;declined=${declinedCount};reopened=${reopenedCount};price=${priceComplaint}`,
    expected_lifetime_service_value_usd: elv, revenue_at_risk_usd: revAtRisk, recovery_probability: recProb, recoverable_revenue_usd: recoverable,
    eligibility_flag: consentService && !suppression && primary.ownership_status_id !== 'OS_SOLD',
    suppression_flag: suppression, model_confidence: round2(rng(0.72, 0.96)),
  })
}

writeCsv('flagship', 'customer', customers)
writeCsv('flagship', 'vehicle', vehicles)
writeCsv('flagship', 'repair_order', repairOrders)
writeCsv('flagship', 'appointment', appointments)
writeCsv('flagship', 'survey_response', surveys)
writeCsv('flagship', 'complaint', complaints)
writeCsv('flagship', 'communication', communications)

// ============================================================
// 4) EVENTS + DERIVED
// ============================================================
console.log('Events & derived...')
writeCsv('flagship', 'event', events)
writeCsv('derived', 'customer_features', features)
writeCsv('derived', 'customer_retention_score', scores)

// campaigns (one per playbook + a few segment-specific)
const campaigns = PLAYBOOKS.map((pb, i) => {
  const segs = SEGMENTS.filter((s) => s.playbook_id === pb.playbook_id)
  const seg = segs[0] || SEGMENTS[i]
  const target = scores.filter((s) => s.playbook_id === pb.playbook_id).length
  const expected = scores.filter((s) => s.playbook_id === pb.playbook_id).reduce((a, s) => a + s.recoverable_revenue_usd, 0)
  return {
    campaign_id: 'CAMP' + pad(i + 1, 3), dealer_id: FLAGSHIP_ID, campaign_name: pb.playbook_name + ' — Q3',
    playbook_id: pb.playbook_id, primary_segment_id: seg.segment_id, treatment_id: seg.treatment_id,
    start_date: daysAgo(rint(20, 80)), status: chance(0.5) ? 'Active' : 'Completed',
    target_count: target, offer: segById[seg.segment_id].treatment_detail.slice(0, 40),
    offer_cost_usd: Math.round(expected * 0.16), expected_recovery_usd: expected,
  }
})
writeCsv('derived', 'campaign', campaigns)

// flagship retention metrics (M01..M09) with control vs treated
const flagRows = scores
const totalScored = flagRows.length
const metricVals = [
  ['M01', 0.74, 0.66], ['M02', 0.71, 0.63], ['M03', 0.19, 0.26], ['M04', 0.28, 0.16],
  ['M05', 0.55, 0.44], ['M06', 0.16, 0.22], ['M07', 0.14, 0.07], ['M08', 0.086, 0.0], ['M09', 0.021, 0.0],
]
const factMetric = metricVals.map(([mid, treated, control]) => ({
  metric_id: mid, dealer_id: FLAGSHIP_ID, period: '2026-Q3',
  treated_value: treated, control_value: control, incremental: round2(treated - control),
  population: totalScored,
}))
writeCsv('derived', 'fact_retention_metric', factMetric)

// ============================================================
// Manifest
// ============================================================
const manifest = Object.entries(counts).map(([table, rows]) => ({ table, rows }))
writeCsv('.', '_manifest', manifest)

const grand = Object.values(counts).reduce((a, b) => a + b, 0)
console.log('\nDONE. Tables:', Object.keys(counts).length, ' Total rows:', grand.toLocaleString())
