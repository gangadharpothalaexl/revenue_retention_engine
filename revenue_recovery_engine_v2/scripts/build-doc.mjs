import fs from 'fs'
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, PageBreak,
  PageOrientation, Footer, PageNumber,
} from 'docx'

const SHOT = 'docs/screenshots'
const BRAND = '2A78D6'
const DARK = '0F1B2D'
const INK = '1F2733'
const MUTED = '52514E'

// ---- PNG dimension reader ----
function pngSize(path) {
  const b = fs.readFileSync(path)
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), buf: b }
}

// ---- builders ----
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 260, after: 120 }, children: [new TextRun({ text: t, bold: true, color: DARK, size: 30 })] })
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 90 }, children: [new TextRun({ text: t, bold: true, color: BRAND, size: 25 })] })
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 150, after: 60 }, children: [new TextRun({ text: t, bold: true, color: INK, size: 22 })] })
const P = (t, opts = {}) => new Paragraph({ spacing: { after: 100, line: 288 }, children: parseRuns(t, opts) })
function parseRuns(t, opts = {}) {
  // supports **bold** segments
  const parts = String(t).split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((p) => p.startsWith('**')
    ? new TextRun({ text: p.slice(2, -2), bold: true, color: opts.color || INK, size: opts.size || 21 })
    : new TextRun({ text: p, color: opts.color || INK, size: opts.size || 21, italics: opts.italics }))
}
const label = (t) => new Paragraph({ spacing: { before: 120, after: 40 }, children: [new TextRun({ text: t, bold: true, color: BRAND, size: 19, allCaps: true })] })
function bullets(items) {
  return items.map((it) => new Paragraph({
    bullet: { level: 0 }, spacing: { after: 54, line: 276 },
    children: Array.isArray(it) ? [new TextRun({ text: it[0] + ' — ', bold: true, color: INK, size: 20 }), new TextRun({ text: it[1], color: MUTED, size: 20 })]
      : [new TextRun({ text: it, color: INK, size: 20 })],
  }))
}
function image(file, opts = {}) {
  const path = `${SHOT}/${file}${file.endsWith('.png') ? '' : '.png'}`
  if (!fs.existsSync(path)) return P(`[missing screenshot: ${file}]`)
  const { w, h, buf } = pngSize(path)
  const maxW = opts.maxW || 620
  const maxH = opts.maxH || 720
  let dw = maxW, dh = Math.round((h / w) * maxW)
  if (dh > maxH) { dh = maxH; dw = Math.round((w / h) * maxH) }
  return new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 60, after: 60 },
    children: [new ImageRun({ type: 'png', data: buf, transformation: { width: dw, height: dh }, altText: { title: file, description: file, name: file } })],
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: 'D0D5DD' }, bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D0D5DD' }, left: { style: BorderStyle.SINGLE, size: 4, color: 'D0D5DD' }, right: { style: BorderStyle.SINGLE, size: 4, color: 'D0D5DD' } },
  })
}
const caption = (t) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: t, italics: true, color: MUTED, size: 17 })] })
const spacer = (n = 120) => new Paragraph({ spacing: { after: n }, children: [] })
const pageBreak = () => new Paragraph({ children: [new PageBreak()] })

// simple 2-col table for KPI/chart definitions
function defTable(rows, headers = ['Name', 'What it means']) {
  const border = { style: BorderStyle.SINGLE, size: 2, color: 'E1E0D9' }
  const borders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border }
  const headRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => new TableCell({
      width: { size: i === 0 ? 34 : 66, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, fill: 'F1F4F8' },
      margins: { top: 60, bottom: 60, left: 90, right: 90 },
      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: DARK, size: 18, allCaps: true })] })],
    })),
  })
  const bodyRows = rows.map((r) => new TableRow({
    children: [
      new TableCell({ width: { size: 34, type: WidthType.PERCENTAGE }, margins: { top: 50, bottom: 50, left: 90, right: 90 }, children: [new Paragraph({ children: [new TextRun({ text: r[0], bold: true, color: INK, size: 18 })] })] }),
      new TableCell({ width: { size: 66, type: WidthType.PERCENTAGE }, margins: { top: 50, bottom: 50, left: 90, right: 90 }, children: [new Paragraph({ children: [new TextRun({ text: r[1], color: MUTED, size: 18 })] })] }),
    ],
  }))
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: [headRow, ...bodyRows] })
}

// ============================================================
// CONTENT
// ============================================================
const doc = []

// ---------- Cover ----------
doc.push(
  new Paragraph({ spacing: { before: 1400, after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'AI-Powered', bold: true, color: BRAND, size: 40 })] }),
  new Paragraph({ spacing: { after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Revenue Recovery Engine', bold: true, color: DARK, size: 68 })] }),
  new Paragraph({ spacing: { before: 120, after: 40 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Application Walkthrough — Tabs, KPIs, Charts & Functionalities', color: INK, size: 26 })] }),
  new Paragraph({ spacing: { after: 600 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Dealer example: ABC Chevrolet · 18,000 customers', italics: true, color: MUTED, size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'Service-Lane Analytics · Closed-Loop Revenue Recovery', color: MUTED, size: 20 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Version 2.0 · React single-page application', color: MUTED, size: 20 })] }),
  pageBreak(),
)

// ---------- Introduction ----------
doc.push(
  H1('1. Introduction'),
  P('The **Revenue Recovery Engine** converts dealer service-lane data into measurable recovered revenue. It covers every customer, detects revenue leakage, predicts churn risk, explains the underlying driver, recommends the next best action, executes recovery campaigns, and continuously learns from the outcomes.'),
  P('The application is organized as a **closed loop** across seven tabs. Work flows left-to-right through the navigation: from executive visibility, through customer coverage, leakage, risk, and root cause, into action execution, and finally into monitoring and model learning — which feeds back into the risk engine.'),
  H2('The 7-step closed-loop flow'),
  ...bullets([
    ['01 · Executive Revenue Command Center', 'Dealer-level revenue leakage, coverage, recovery opportunity, and approvals.'],
    ['02 · Customer 360 & Coverage', 'Unified profiles and validation of 100% segmentation coverage.'],
    ['03 · Revenue Leakage & Opportunity', 'Leakage quantified by lifecycle stage, segment, and recovery value.'],
    ['04 · Risk Prediction & Churn Intelligence', 'Churn, repeat-repair, and revenue-weighted risk scoring.'],
    ['05 · Driver Analysis & Root Cause', 'Why customers are at risk and which dealer processes are failing.'],
    ['06 · Next Best Action & Campaign Execution', 'Offer, channel, timing, approval, and execution workflow.'],
    ['07 · Monitoring, Feedback & Learning', 'Recovered revenue, ROI, retained customers, and model learning.'],
  ]),
  H2('The 18,000-customer segmentation (ABC Chevrolet)'),
  P('Every customer receives exactly **one** primary lifecycle segment, **one** risk status, and **one** recommended treatment path. Coverage is 100% with zero unclassified customers.'),
  defTable([
    ['Warranty / Free Service', '2,500 customers · Onboarding, education, trust building'],
    ['First Paid Service Due', '1,200 customers · 3-year / 5-year package conversion'],
    ['Healthy Regular Service', '5,500 customers · Loyalty & normal lifecycle engagement'],
    ['Medium-Risk Monitoring', '2,000 customers · Preventive reminders & soft offers'],
    ['Lapsed / Dormant', '3,500 customers · Win-back campaign'],
    ['Quality Issue / Complaint Risk', '2,000 customers · Goodwill recovery & dealer action'],
    ['Ownership / Data Validation', '1,300 customers · Validate, cleanse, suppress wrong outreach'],
  ], ['Segment', 'Count & primary treatment']),
  spacer(80),
  P('**Headline metrics:** 18,000 managed customers · 100% coverage · 0 unclassified · $2.8M revenue at risk · $1.1M recoverable revenue.'),
  pageBreak(),
)

// ---------- Global controls ----------
doc.push(
  H1('2. Global Controls (all tabs)'),
  P('A consistent header and filter bar sit above every tab and scope the whole application to the selected context.'),
  ...bullets([
    ['Dealer / Region / Brand selector', 'Top header. Filters all KPIs, charts, tables, and action queues to the selected scope.'],
    ['Date range selector', 'Supports Last 30/60/90 days, MTD, QTD, YTD, and custom ranges.'],
    ['Segment filter', 'Warranty, First Paid, Healthy, Medium Risk, Lapsed, Quality Issue, Data Validation — filters customer tables and queues.'],
    ['Risk level filter', 'High / Medium / Low, plus revenue-weighted priority.'],
    ['Export / Share', 'Exports the filtered table, a chart snapshot, or a manager-ready summary.'],
    ['Ask AI / Advisor assistant', 'Plain-language questions such as "show top revenue recovery opportunities for ABC Chevrolet".'],
  ]),
  pageBreak(),
)

// ---------- Tabs content model ----------
const TABS = [
  {
    n: 3, title: 'Executive Revenue Command Center', key: 'exec',
    intro: 'The landing screen for executives and dealer managers. It answers: how much revenue is at risk, where recovery is possible, which customer groups need action, and what approvals are pending.',
    flow: 'Dealer selected → revenue health shown → opportunity prioritized → executive approves campaign or dealer action → user drills into a detailed tab.',
    subs: [
      {
        img: 'exec-1', name: 'Overview', cap: 'Executive Command Center — Overview',
        desc: 'A single-page summary of revenue health: the KPI deck, the leakage funnel, risk mix, revenue-at-risk by segment, the recovery trend, and the top opportunities.',
        kpis: [
          ['Managed Customers', 'Total customer universe under management (18,000). Confirms the population size.'],
          ['Revenue at Risk', 'Estimated future service value exposed to churn or leakage ($2.8M).'],
          ['Recoverable Revenue', 'Revenue at risk × recovery probability ($1.1M) — the realistic target.'],
          ['Recovered (to date)', 'Revenue realized after intervention ($612K) with the running ROI (4.2×).'],
          ['High-Risk Customers', 'Customers above the high-risk threshold — the primary action queue.'],
          ['Coverage Rate / Net Recovery / Retention Lift', 'Coverage confirms no customer is missed; net recovery is after cost; retention lift is vs a control group.'],
        ],
        charts: [
          ['Revenue Leakage Funnel', 'Shows drop-off from total service opportunity → reachable → targeted → recoverable → recovered.'],
          ['Risk Distribution (donut)', 'High / medium / low risk mix across the managed base.'],
          ['Revenue at Risk by Segment (bar)', 'Which lifecycle segment contributes the most leakage, with recoverable overlaid.'],
          ['Recovery Trend (area)', 'Recovered revenue over the last 12 months.'],
        ],
        actions: [['Top Recovery Opportunities table', 'Ranked by net recoverable value & urgency, with an "Open Leakage" drill-through.']],
      },
      {
        img: 'exec-2', name: 'Dealer Benchmarking', cap: 'Executive Command Center — Dealer Benchmarking',
        desc: 'Compares ABC Chevrolet against the region / network on leakage, recovery, complaints, repeat repair, and CSI.',
        kpis: [['Rank / Leakage vs best / Recovery vs avg', 'Positions the dealer against peers and the network average.']],
        charts: [['Dealer ranking table', 'Full peer comparison with the current dealer highlighted.'], ['Benchmark heatmap', 'Green = healthy, red = abnormal leakage or complaint risk, across four metrics.']],
      },
      {
        img: 'exec-3', name: 'Approval Queue', cap: 'Executive Command Center — Approval Queue',
        desc: 'Executive decisions waiting for approval: campaign approvals, goodwill exceptions, and service-quality escalations.',
        kpis: [['Pending Approvals / Expected Recovery / Cost', 'Volume awaiting decision, the recovery at stake, and the campaign cost.']],
        actions: [['Approve / Hold / Reject', 'Each queued item can be approved, held, or rejected inline — the card updates immediately and records the decision.']],
      },
      {
        img: 'exec-4', name: 'Priority Alerts', cap: 'Executive Command Center — Priority Alerts',
        desc: 'High-impact revenue and churn alerts — a high-risk surge, a complaint spike, a repeat-repair cluster, and positive campaign signals.',
        charts: [['High-risk surge trend', 'Weekly movement of customers into the High-risk tier.']],
        actions: [['Quick Actions', 'One-click jumps to the risk queue, driver analysis, and recommended actions.']],
      },
    ],
  },
  {
    n: 4, title: 'Customer 360 & Coverage', key: 'c360',
    intro: 'The foundation tab. It builds a unified view of every customer and validates 100% coverage before any recovery action is triggered.',
    flow: 'Raw dealer data → customer identity & vehicle profile → coverage validation → lifecycle segment → eligible for revenue / risk actions.',
    subs: [
      {
        img: 'c360-1', name: 'Customer Universe', cap: 'Customer 360 — Customer Universe',
        desc: 'Total managed customers and coverage validation, with the full segmentation grid.',
        kpis: [
          ['Total Managed Customers', 'All active records after dedupe & eligibility (18,000).'],
          ['Segmented / Unclassified', 'Confirms segment completeness; unclassified should be zero.'],
          ['Coverage Rate', 'Segmented ÷ managed = 100%.'],
        ],
        charts: [['Segmentation grid', 'One card per segment with count, share, and treatment.'], ['Coverage waterfall', 'Raw DMS records → dedupe → eligible → managed.'], ['Contactability by channel (donut)', 'Reachability across SMS / Email / WhatsApp / Phone.']],
      },
      {
        img: 'c360-2', name: 'Customer 360 Profile', cap: 'Customer 360 — Profile (searchable)',
        desc: 'An individual customer and vehicle profile. The table is searchable by name, ID, VIN, or model, and every row opens a full profile drawer.',
        kpis: [['Search & filter', 'Combines with the global segment and risk filters to narrow the list.']],
        actions: [
          ['Open Customer 360', 'Click any row to open the profile drawer (identity, vehicle, experience, and timeline).'],
          ['Send to Advisor', 'Creates an advisor follow-up task from the drawer.'],
        ],
      },
      {
        img: 'c360-3', name: 'Lifecycle Segmentation', cap: 'Customer 360 — Lifecycle Segmentation',
        desc: 'Primary segment assignment, segment sizes, movement rules, and the net flow between segments.',
        charts: [['Segment mix (treemap)', 'Distribution of the base across primary segments.'], ['Segment movement rules', 'How a customer transitions between segments and the trigger for each move.'], ['Segment movement flow', 'Net customer flow between segments over the last 90 days.']],
      },
      {
        img: 'c360-4', name: 'Data Quality & Validation', cap: 'Customer 360 — Data Quality & Validation',
        desc: 'Invalid profiles, duplicates, ownership changes, and contactability — the issues that must be resolved before campaigns run.',
        kpis: [['DQ Score / Valid Contact / Duplicates / Ownership Pending', 'Readiness for campaign personalization and accurate targeting.']],
        actions: [['Run Validation Batch / Resolve', 'Routes profiles to the data-quality queue and suppresses wrong outreach until resolved.']],
      },
    ],
  },
  {
    n: 5, title: 'Revenue Leakage & Opportunity', key: 'leak',
    intro: 'Quantifies where revenue is leaking and how much can realistically be recovered — by segment, category, and intervention type.',
    flow: 'Segment selected → leakage calculated → recoverable value estimated → priority assigned → campaign / NBA workflow created.',
    subs: [
      {
        img: 'leak-1', name: 'Leakage Overview', cap: 'Revenue Leakage — Overview',
        desc: 'High-level revenue-at-risk and recoverable revenue with the leakage funnel and segment ranking.',
        kpis: [['Total Revenue at Risk / Expected Recoverable / Net Recovery / Recovery Probability', 'Gross opportunity, realistic target, profitable value after cost, and blended recovery rate.']],
        charts: [['Leakage funnel', 'Opportunity → reachable → targeted → recoverable → recovered.'], ['Segment ranking', 'Revenue-at-risk contribution per segment.'], ['Leakage trend', 'Total revenue at risk declining over time as actions land.']],
      },
      {
        img: 'leak-2', name: 'Opportunity Prioritization', cap: 'Revenue Leakage — Opportunity Prioritization',
        desc: 'A ranked opportunity backlog with an opportunity matrix plotting size, probability, and urgency.',
        charts: [['Opportunity matrix (bubble)', 'Recovery probability × net value × customer count (bubble size). Top-right, large bubbles are the best opportunities.']],
        actions: [['+ Campaign', 'Creates a draft campaign from any opportunity and sends it to the NBA engine.']],
      },
      {
        img: 'leak-3', name: 'Leakage Categories', cap: 'Revenue Leakage — Categories',
        desc: 'Revenue loss broken down by reason (lapse, quality failure, unconverted first-paid, post-warranty drop-off, data issues).',
        charts: [['Revenue loss by reason', 'At-risk and recoverable per leakage category.'], ['Net recovery by action type', 'Compares win-back, packages, goodwill, preventive, loyalty, and data validation.']],
      },
      {
        img: 'leak-4', name: 'Financial Assumptions', cap: 'Revenue Leakage — Financial Assumptions (interactive)',
        desc: 'Editable assumptions used in every calculation. Sliders recompute the business case live — the finance "what-if" model.',
        kpis: [['Gross Opportunity / Expected Recoverable / Net Recovery / Projected ROI', 'Recomputed instantly as assumptions change.']],
        actions: [['Adjust sliders', 'Average RO value, visit frequency, recovery probability, offer cost, campaign cost.'], ['Save / Reset', 'Assumptions are versioned with an approval log (finance audit trail).']],
      },
    ],
  },
  {
    n: 6, title: 'Risk Prediction & Churn Intelligence', key: 'risk',
    intro: 'Customer-level ML intelligence: who is likely to churn, why they are high risk, and how much revenue is exposed.',
    flow: 'Customer scored → risk tier assigned → reason code generated → revenue at risk attached → action sent to the NBA / campaign workflow.',
    subs: [
      {
        img: 'risk-1', name: 'Risk Overview', cap: 'Risk Prediction — Overview',
        desc: 'Aggregate risk with revenue-weighted ranking, the risk-tier distribution, and the top high-risk customers.',
        kpis: [['High-Risk Customers / Revenue-Weighted Risk / Avg Churn Probability / Prediction Coverage', 'The urgent target, the value-weighted exposure, segment health, and model applicability.']],
        charts: [['Revenue-weighted risk ranking', 'Segments ranked by risk-weighted revenue exposure.'], ['Risk distribution (donut)', 'High / medium / low mix.']],
      },
      {
        img: 'risk-2', name: 'Customer Risk Queue', cap: 'Risk Prediction — Customer Risk Queue',
        desc: 'A prioritized, sortable, paginated table with score, revenue at risk, reason, and recommended action. Respects the global segment / risk filters.',
        actions: [
          ['Review (row)', 'Opens the model-explanation drawer for that customer.'],
          ['Approve / Hold / Exclude', 'Approves the recommended action, holds with a reason, or excludes on a business rule.'],
          ['Sort', 'By revenue at risk, risk score, or customer value.'],
        ],
      },
      {
        img: 'risk-3', name: 'Model Explanation', cap: 'Risk Prediction — Model Explanation (SHAP-style)',
        desc: 'Why the model scores customers high risk — global feature impact plus model-quality metrics.',
        kpis: [['AUC / Precision / Recall / Confidence', 'Model discrimination and trust metrics for governance.']],
        charts: [['Feature Impact (SHAP-style)', 'Top drivers pushing risk up (red) or down (green). Recency of last service dominates; loyalty engagement pulls risk down.']],
      },
      {
        img: 'risk-4', name: 'Risk Movement', cap: 'Risk Prediction — Risk Movement',
        desc: 'How risk changes over time and after treatment.',
        kpis: [['Risk Movement Up / Down / Net / Churn Rate', 'Early warning vs treatment success, and the overall churn-rate trend.']],
        charts: [['Risk trend & churn-probability trend', 'Both declining as interventions land.'], ['Segment transition (before vs after)', 'Customers leaving the high-risk tier after treatment.']],
      },
    ],
  },
  {
    n: 7, title: 'Driver Analysis & Root Cause', key: 'driver',
    intro: 'Operational intelligence: which service issues, complaints, and dealer behaviors drive churn and revenue leakage.',
    flow: 'Risk reason detected → root cause grouped → affected customers & revenue quantified → dealer action assigned → improvement tracked.',
    subs: [
      {
        img: 'driver-1', name: 'Driver Overview', cap: 'Driver Analysis — Overview (Pareto)',
        desc: 'The top business and operational drivers, quantified and ranked.',
        kpis: [['Root Causes Tracked / Top Driver Impact / Affected Customers / Process-Driven Share', 'Scope, the single biggest driver, reach, and how much is dealer-fixable vs customer behavior.']],
        charts: [['Root Cause Pareto', 'Bars = revenue impact, line = cumulative %. A few causes drive the majority of leakage.'], ['Driver detail table', 'Each root cause linked to revenue, customers, and category.']],
      },
      {
        img: 'driver-2', name: 'Complaint & Sentiment', cap: 'Driver Analysis — Complaint & Sentiment',
        desc: 'Customer feedback and dissatisfaction themes (NLP-clustered).',
        kpis: [['Complaint Volume / Detractors / Response Time / Resolution', 'Experience issues and recovery speed.']],
        charts: [['Complaint theme cloud', 'Top feedback themes sized by mention volume.'], ['Sentiment by category', 'Positive vs negative share across experience themes.']],
      },
      {
        img: 'driver-3', name: 'Repeat Repair / Comebacks', cap: 'Driver Analysis — Repeat Repair / Comebacks',
        desc: 'Service-quality and first-time-fix issues.',
        kpis: [['Repeat Repair Rate / First-Time Fix / Hotspot', 'Core service-quality KPIs and the biggest comeback hotspot.']],
        charts: [['Repeat repair heatmap', 'Repeat-repair rate by model × issue — darker = higher comeback rate.'], ['Service-line & technician patterns', 'Where comebacks concentrate and first-time-fix by team.']],
      },
      {
        img: 'driver-4', name: 'Dealer Action Board', cap: 'Driver Analysis — Dealer Action Board (Kanban)',
        desc: 'Corrective-action tracking across Open → In Progress → Blocked → Done.',
        kpis: [['Open Actions / Revenue Under Action / Blocked / Completed', 'The corrective-action pipeline and the revenue it addresses.']],
        actions: [['Move cards / Create Action', 'Advance actions through the board; each card shows owner, due date, priority, and revenue impact.']],
        charts: [['Before / After root-cause reduction', 'Repeat repair & complaints falling after dealer action.']],
      },
    ],
  },
  {
    n: 8, title: 'Next Best Action & Campaign Execution', key: 'nba',
    intro: 'Turns insight into approved offers, advisor tasks, campaigns, and engagement workflows across SMS, email, WhatsApp, CRM, and DMS booking.',
    flow: 'Recommendation generated → manager approves / holds / rejects → campaign or advisor task launched → outcome captured for monitoring.',
    subs: [
      {
        img: 'nba-1', name: 'Recommendation Queue', cap: 'Next Best Action — Recommendation Queue',
        desc: 'NBA recommendations awaiting a decision — best offer, channel, and timing per customer.',
        kpis: [['NBA Recommendations / Pending / Expected Recovery / Approved', 'Decisioning volume, bottleneck, value, and readiness.']],
        charts: [['Approval funnel', 'Draft → approved → launched → completed.'], ['Channel mix & recommended offer mix', 'Reachable-channel split and offer distribution.']],
        actions: [['Approve / Hold / Reject', 'Inline decision per recommendation.']],
      },
      {
        img: 'nba-2', name: 'Campaign Builder', cap: 'Next Best Action — Campaign Builder (interactive)',
        desc: 'Create a campaign from a segment / opportunity. Eligibility rules recompute audience and expected recovery live.',
        kpis: [['Audience / Expected Recovery / Net Value', 'Recomputed as segment, eligibility, and options change.']],
        actions: [
          ['Select segment, offer, channel, schedule', 'Configure the campaign.'],
          ['Eligibility toggles', 'Only reachable customers; exclude no-consent — prevents wrong outreach and over-discounting.'],
          ['Send Test / Save Draft / Submit for Approval', 'Preview, save, or route the campaign into the approval workflow.'],
        ],
      },
      {
        img: 'nba-3', name: 'Offer Library', cap: 'Next Best Action — Offer Library',
        desc: 'Reusable offers and rules — service packages, win-back, goodwill, inspections, loyalty.',
        actions: [['Enable / Disable / New Offer', 'Toggle an offer’s availability to campaigns or create a new template.']],
      },
      {
        img: 'nba-4', name: 'Advisor Task Queue', cap: 'Next Best Action — Advisor Task Queue',
        desc: 'High-touch advisor follow-ups and service-manager callbacks with customer context.',
        kpis: [['Advisor Tasks / Due Today / Completed / Expected Recovery', 'The human-touch workload and its value.']],
        actions: [['Complete', 'Marks a task done and captures the outcome for monitoring.']],
      },
    ],
  },
  {
    n: 9, title: 'Monitoring, Feedback & Learning', key: 'monitor',
    intro: 'The closed-loop performance tab: did the actions actually recover revenue, retain customers, improve experience, and improve future recommendations?',
    flow: 'Campaign outcome captured → revenue attributed → performance measured → model / drift monitored → recommendations improved.',
    subs: [
      {
        img: 'monitor-1', name: 'Performance Overview', cap: 'Monitoring — Performance Overview',
        desc: 'Overall recovery and campaign performance.',
        kpis: [['Revenue Recovered / Net Recovery / Campaign ROI / Retention Lift', 'Value delivered, profitability, efficiency, and causal impact.'], ['Booked / Completed / Churn Reduction / Conversion', 'The recovery funnel outcomes.']],
        charts: [['Recovery performance trend', 'Recovered revenue over 12 months.'], ['ROI by campaign', 'Financial efficiency per campaign.']],
      },
      {
        img: 'monitor-2', name: 'Campaign Performance', cap: 'Monitoring — Campaign Performance',
        desc: 'Campaign-level results and funnel metrics.',
        charts: [['Campaign funnel', 'Targeted → reached → booked → completed.'], ['Expected vs actual recovery', 'Realized vs forecast per campaign.'], ['Control vs treatment lift', 'Causal improvement where control groups exist.']],
        actions: [['Campaign detail table', 'Reached, engaged, booked, completed, recovered, and ROI per campaign.']],
      },
      {
        img: 'monitor-3', name: 'Model Monitoring', cap: 'Monitoring — Model Monitoring',
        desc: 'Model performance and drift checks — the governance view.',
        kpis: [['AUC / Coverage / Drift / Next Retrain', 'Discrimination, applicability, stability, and retraining schedule.']],
        charts: [['Model drift monitor', 'Population stability index with an alert threshold at 0.10.'], ['Model health scorecard', 'Precision, recall, confidence, drift status.']],
        actions: [['Trigger Model Retraining', 'Starts the retraining workflow once enough outcomes are captured.']],
      },
      {
        img: 'monitor-4', name: 'Learning Loop', cap: 'Monitoring — Learning Loop (four feedback loops)',
        desc: 'How the engine continuously improves — the four feedback loops and how segment response feeds NBA & offer strategy.',
        kpis: [['Outcomes Captured / Best-Action Win Rate / Model Improvement / Loops Active', 'The learning signal and its effect.']],
        charts: [['Four feedback loops', 'Data Quality, Re-Engagement, Dealer Root Cause, and Model Learning — each with its business purpose.'], ['Segment response rate', 'Which segments respond best, feeding NBA & offer updates.']],
        actions: [['Create Optimization / Export / Close Learning Loop', 'Generate the next improvement and mark outcomes available for model feedback.']],
      },
    ],
  },
]

for (const tab of TABS) {
  doc.push(H1(`${tab.n}. Tab ${tab.n - 2}: ${tab.title}`))
  doc.push(P(tab.intro))
  doc.push(P('**Screen flow:** ' + tab.flow, { italics: false }))
  for (const s of tab.subs) {
    doc.push(H2(s.name))
    doc.push(P(s.desc))
    doc.push(image(s.img))
    doc.push(caption(s.cap))
    if (s.kpis) { doc.push(label('KPIs')); doc.push(...bullets(s.kpis)) }
    if (s.charts) { doc.push(label('Charts & Visuals')); doc.push(...bullets(s.charts)) }
    if (s.actions) { doc.push(label('Buttons & Functionality')); doc.push(...bullets(s.actions)) }
    doc.push(spacer(60))
  }
  doc.push(pageBreak())
}

// ---------- Interactions ----------
doc.push(
  H1('10. Key Interactions'),
  P('Beyond the tab screens, the application includes interactive drawers and an AI assistant.'),
  H2('Ask AI — Revenue Advisor'),
  P('A plain-language assistant that answers questions about coverage, risk, and recovery directly from the data.'),
  image('x-askai', { maxH: 640 }),
  caption('Ask AI answering "show top revenue recovery opportunities"'),
  pageBreak(),
  H2('Customer 360 Profile Drawer'),
  P('Opened from any customer row: risk score, revenue at risk, identity & vehicle, experience metrics, and a full customer timeline.'),
  image('x-drawer', { maxH: 640 }),
  caption('Customer profile drawer with timeline'),
  pageBreak(),
  H2('Model Explanation Drawer'),
  P('Opened from the risk queue: the per-customer reason the model scored them high, top contributing features, reason codes, and the recommended next best action with Approve / Hold / Exclude controls.'),
  image('x-explain', { maxH: 640 }),
  caption('Per-customer model explanation & action drawer'),
  pageBreak(),
)

// ---------- Appendices ----------
doc.push(
  H1('11. Appendix — Key Data Inputs'),
  defTable([
    ['Customer identity', 'Customer/household ID, name, email, phone, address, consent, preferred channel.'],
    ['Vehicle & ownership', 'VIN, make, model, year, purchase date, ownership status, mileage, warranty status.'],
    ['Service history', 'Repair orders, RO amount, service date, labor, parts, complaint code, technician, advisor.'],
    ['Campaign engagement', 'Message sent/open/click, appointment booked, offer redeemed, suppression reason.'],
    ['Customer experience', 'NPS, CSI, complaint notes, sentiment, response time, issue status.'],
    ['Financial assumptions', 'Average RO value, visit frequency, offer cost, campaign cost, recovery probability.'],
  ], ['Data domain', 'Example fields']),
  H1('12. Appendix — User Roles'),
  defTable([
    ['Executive / Dealer Principal', 'Reviews revenue risk, recovery, benchmark; approves priority campaigns, escalates issues.'],
    ['Service Manager', 'Manages service-quality issues; assigns root-cause owners, approves goodwill, monitors repeat repairs.'],
    ['Campaign Manager', 'Builds and launches campaigns; selects offer/channel, launches, monitors performance.'],
    ['Advisor', 'Executes high-touch callbacks; books appointments and updates task outcomes.'],
    ['Analyst / Data Steward', 'Validates segmentation & data quality; reclassifies segments, merges duplicates.'],
    ['Data Science / Admin', 'Maintains risk models & learning loops; monitors drift, triggers retraining.'],
  ], ['Role', 'Primary responsibilities & high-value actions']),
)

// ============================================================
const document = new Document({
  creator: 'Revenue Recovery Engine',
  title: 'Revenue Recovery Engine — Application Walkthrough',
  styles: { default: { document: { run: { font: 'Calibri', size: 21, color: INK } } } },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1000, bottom: 1000, left: 1080, right: 1080 } } },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
        new TextRun({ text: 'Revenue Recovery Engine · ABC Chevrolet · ', color: MUTED, size: 16 }),
        new TextRun({ children: ['Page ', PageNumber.CURRENT], color: MUTED, size: 16 }),
      ] })] }),
    },
    children: doc,
  }],
})

const buf = await Packer.toBuffer(document)
fs.mkdirSync('docs', { recursive: true })
fs.writeFileSync('docs/Revenue_Recovery_Engine_Walkthrough.docx', buf)
console.log('Wrote docs/Revenue_Recovery_Engine_Walkthrough.docx', (buf.length / 1024 / 1024).toFixed(2), 'MB')
