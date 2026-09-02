import fs from 'fs'
import path from 'path'
import { GROUPS, TABLES } from './dict-meta.mjs'
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, PageBreak, Footer, PageNumber,
} from 'docx'

const CSV = path.resolve('data_model/csv')

// row counts from manifest
const manifest = {}
fs.readFileSync(path.join(CSV, '_manifest.csv'), 'utf8').split('\n').slice(1).filter(Boolean).forEach((l) => { const [t, r] = l.split(','); manifest[t] = +r })

// group → subfolder
const SUB = { reference: 'reference', network: 'network', flagship: 'flagship', derived: 'derived' }

// ---- validate documented fields vs actual CSV headers ----
console.log('Validating field coverage...')
for (const t of TABLES) {
  const p = path.join(CSV, SUB[t.group], t.name + '.csv')
  if (!fs.existsSync(p)) { console.warn('  MISSING CSV', t.name); continue }
  const header = fs.readFileSync(p, 'utf8').split('\n')[0].split(',')
  const documented = new Set(t.fields.flatMap((f) => f[0].split(' / ').map((x) => x.trim())))
  const missing = header.filter((h) => !documented.has(h))
  if (missing.length) console.warn(`  ${t.name}: undocumented columns → ${missing.join(', ')}`)
}

// segmentation reference for appendix
const readCsv = (sub, name) => {
  const l = fs.readFileSync(path.join(CSV, sub, name + '.csv'), 'utf8').split('\n').filter(Boolean)
  const h = l[0].split(',')
  return l.slice(1).map((r) => { const c = r.match(/("([^"]|"")*"|[^,]*)(,|$)/g).slice(0, h.length).map((x) => x.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')); const o = {}; h.forEach((k, i) => (o[k] = c[i])); return o })
}
const segs = readCsv('reference', 'dim_segment')
const stages = Object.fromEntries(readCsv('reference', 'dim_stage').map((s) => [s.stage_id, s.stage_name]))
const rcs = Object.fromEntries(readCsv('reference', 'dim_root_cause').map((s) => [s.root_cause_id, s.category]))
const trs = Object.fromEntries(readCsv('reference', 'dim_treatment').map((s) => [s.treatment_id, s.action_type]))
const pbs = Object.fromEntries(readCsv('reference', 'dim_journey_playbook').map((s) => [s.playbook_id, s.playbook_name]))

// ============================================================
// MARKDOWN
// ============================================================
const md = []
const grand = Object.values(manifest).reduce((a, b) => a + b, 0)
md.push(`# Revenue Retention Engine — Data Model & Data Dictionary`)
md.push(`\n*Mock / synthetic data model for a U.S. OEM dealership service-retention engine. Grounded in the **Service-Retention Segmentation Model** and the **Top 10 U.S. Dealership Service Retention Studies** report.*`)
md.push(`\n**${TABLES.length} tables · ${grand.toLocaleString()} rows · OEM network of 40 dealers · flagship dealer (ABC Chevrolet) at 18,000 customers in full detail.**\n`)

md.push(`## 1. Design principles (from the source documents)`)
md.push(`
- **Two-axis tagging.** Every customer gets a **lifecycle stage** *and* a specific **root-cause segment** — kept separate so two customers with the same risk get different, relevant treatments (a price complaint and a scheduling complaint never get the same fix).
- **Who / why / what are separate.** \`retention_risk_score\` identifies **who** may leave, \`root_cause_id\` / \`reason_code\` identify **why**, and \`recommended_treatment_id\` (with the playbook) determines **what** to do. These live in \`customer_retention_score\` as distinct columns.
- **Stage → Segment → Root cause → Playbook → Treatment.** Treatments are never selected straight from a stage; the root cause fires one of **8 journey playbooks**.
- **Eligibility & suppression first.** Consent, ownership validity, contact caps and suppression gate every action.
- **Canonical events.** A single event stream (\`event\`) materializes the 12 canonical events the engine reacts to.
- **Study-grounded economics.** Expected lifetime service value is seeded from the studies (≈ **\\$12,398** lifetime service revenue lost when a buyer services elsewhere).
`)

md.push(`## 2. The 8 model layers → where they live`)
md.push(`
| Layer (studies model) | Tables that carry it |
|---|---|
| Eligibility | \`customer\` (consent, suppression, contact cap), \`vehicle\` (ownership status) |
| Ownership / service lifecycle | \`dim_stage\`, \`vehicle\` (delivery, warranty, comp maintenance) |
| Service behavior | \`repair_order\`, \`customer_features\` (recency, frequency, monetary, provider) |
| Operational experience | \`appointment\` (lead time, wait, parts delay), \`repair_order.fixed_first_time_flag\` |
| Customer perception | \`survey_response\` (CSI/NPS, fairness), \`complaint\` |
| Retention risk | \`customer_retention_score.retention_risk_score\` / \`risk_tier\` / \`churn_probability\` |
| Root cause | \`dim_root_cause\`, \`customer_retention_score.root_cause_id\` / \`reason_code\` |
| Treatment | \`dim_treatment\`, \`dim_journey_playbook\`, \`customer_retention_score.recommended_treatment_id\` |
`)

md.push(`## 3. Architecture & hierarchy`)
md.push(`
\`\`\`
OEM (dim_oem)
 └─ Region (dim_region)
     └─ Dealer (dim_dealer)  ──▶ network rollup KPIs (fact_dealer_retention_kpi)
         └─ Customer (customer)                [flagship dealer only, full detail]
             ├─ Vehicle (vehicle) ─ Repair order (repair_order) ─ Appointment (appointment) ─ Survey (survey_response)
             ├─ Complaint (complaint)
             ├─ Communication (communication)
             ├─ Event stream (event)
             ├─ Features (customer_features)          [derived]
             └─ Retention score (customer_retention_score)  [derived: who / why / what]
\`\`\`
`)

md.push(`## 4. Entity-relationship diagram`)
md.push('\n```mermaid')
md.push(`erDiagram
  dim_oem ||--o{ dim_dealer : has
  dim_region ||--o{ dim_dealer : groups
  dim_dealer ||--o{ fact_dealer_retention_kpi : rolls_up
  dim_dealer ||--o{ customer : manages
  customer ||--o{ vehicle : owns
  vehicle ||--o{ repair_order : generates
  repair_order ||--o| appointment : booked_as
  repair_order ||--o{ survey_response : rated_by
  customer ||--o{ complaint : files
  customer ||--o{ communication : receives
  customer ||--o{ event : streams
  customer ||--|| customer_features : has
  customer ||--|| customer_retention_score : scored_as
  dim_stage ||--o{ dim_segment : contains
  dim_root_cause ||--o{ dim_segment : reason_of
  dim_treatment ||--o{ dim_segment : action_of
  dim_journey_playbook ||--o{ dim_segment : playbook_of
  dim_segment ||--o{ customer_retention_score : assigned
  dim_service_category ||--o{ repair_order : categorizes
  dim_powertrain ||--o{ vehicle : type_of
  dim_event_type ||--o{ event : typed
  dim_metric ||--o{ fact_retention_metric : measured_by
  dim_dealer ||--o{ campaign : runs`)
md.push('```\n')

// table catalog
md.push(`## 5. Table catalog`)
for (const g of Object.keys(GROUPS)) {
  md.push(`\n### ${GROUPS[g]}`)
  md.push(`\n| Table | Rows | Grain | Description |`)
  md.push(`|---|--:|---|---|`)
  for (const t of TABLES.filter((x) => x.group === g)) md.push(`| \`${t.name}\` | ${(manifest[t.name] ?? 0).toLocaleString()} | ${t.grain} | ${t.desc} |`)
}

// field dictionary
md.push(`\n## 6. Field dictionary`)
for (const g of Object.keys(GROUPS)) {
  md.push(`\n### ${GROUPS[g]}`)
  for (const t of TABLES.filter((x) => x.group === g)) {
    md.push(`\n#### \`${t.name}\`  ·  ${(manifest[t.name] ?? 0).toLocaleString()} rows`)
    md.push(`${t.desc}`)
    md.push(`\n| Field | Type | Description |`)
    md.push(`|---|---|---|`)
    for (const f of t.fields) md.push(`| \`${f[0]}\` | ${f[1]} | ${f[2]} |`)
  }
}

// segmentation appendix
md.push(`\n## 7. Appendix — Segmentation reference (stage → segment → reason → treatment → playbook)`)
md.push(`\n| Segment | Stage | Root cause | Treatment | Playbook | Base risk |`)
md.push(`|---|---|---|---|---|--:|`)
for (const s of segs) md.push(`| ${s.segment_name} | ${stages[s.stage_id]} | ${rcs[s.root_cause_id]} | ${trs[s.treatment_id]} | ${pbs[s.playbook_id]} | ${s.base_risk} |`)

md.push(`\n## 8. Loading & join keys`)
md.push(`
- All files are UTF-8 CSV with a header row, under \`data_model/csv/{reference,network,flagship,derived}/\`.
- Primary keys are the \`*_id\` columns; foreign keys are named identically to the primary key they reference (e.g., \`repair_order.customer_id\` → \`customer.customer_id\`).
- Load order for a relational DB: **reference → network → flagship (customer → vehicle → repair_order → appointment → survey_response / complaint / communication → event) → derived**.
- The \`event\` table is the canonical event stream and can be replayed to reconstruct state; \`customer_retention_score\` is a point-in-time snapshot (\`score_date\`).
`)

md.push(`\n## 9. Decisioning-flow mapping (studies model, 10 steps)`)
md.push(`
| Step | Backed by |
|---|---|
| 1. Verify customer & vehicle | \`customer\` (consent), \`vehicle.ownership_status_id\` |
| 2. Detect service event | \`event\` / \`dim_event_type\` |
| 3. Apply safety & suppression | \`customer.suppression_flag\`, \`complaint.status = Open\` |
| 4. Estimate retention risk | \`customer_retention_score.retention_risk_score\` |
| 5. Diagnose reason | \`customer_retention_score.root_cause_id\` / \`reason_code\` |
| 6. Check operational feasibility | \`appointment\`, \`dim_dealer\` (bays, mobile, EV cert) |
| 7. Select next-best treatment | \`recommended_treatment_id\`, \`dim_treatment\` |
| 8. Activate journey | \`campaign\`, \`communication\`, \`dim_journey_playbook\` |
| 9. Exit on outcome | \`event\` (service_booked / repair_order_completed / ownership_changed) |
| 10. Measure incremental retention | \`fact_retention_metric\`, \`fact_dealer_retention_kpi\` |
`)

md.push(`\n---\n*Synthetic data — deterministically generated by \`data_model/generate.mjs\`. Values are illustrative and internally consistent; they do not represent real customers or a real dealership. Regenerate with \`node data_model/generate.mjs\`.*`)

fs.writeFileSync('data_model/DATA_DICTIONARY.md', md.join('\n'))
console.log('Wrote data_model/DATA_DICTIONARY.md')

// ============================================================
// WORD (.docx)
// ============================================================
const BRAND = '2A78D6', DARK = '0F1B2D', INK = '1F2733', MUTED = '52514E'
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 260, after: 110 }, children: [new TextRun({ text: t, bold: true, color: DARK, size: 30 })] })
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 80 }, children: [new TextRun({ text: t, bold: true, color: BRAND, size: 24 })] })
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 150, after: 50 }, children: [new TextRun({ text: t, bold: true, color: INK, size: 21 })] })
function P(t) {
  const parts = String(t).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean)
  return new Paragraph({ spacing: { after: 90, line: 276 }, children: parts.map((p) => p.startsWith('**') ? new TextRun({ text: p.slice(2, -2), bold: true, color: INK, size: 20 }) : p.startsWith('`') ? new TextRun({ text: p.slice(1, -1), font: 'Consolas', size: 18, color: '9c1f6a' }) : new TextRun({ text: p, color: INK, size: 20 })) })
}
const spacer = () => new Paragraph({ spacing: { after: 80 }, children: [] })
const pb = () => new Paragraph({ children: [new PageBreak()] })
function tbl(headers, rows, widths) {
  const b = { style: BorderStyle.SINGLE, size: 2, color: 'E1E0D9' }
  const borders = { top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b }
  const head = new TableRow({ tableHeader: true, children: headers.map((h, i) => new TableCell({ width: { size: widths[i], type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F4F8' }, margins: { top: 40, bottom: 40, left: 80, right: 80 }, children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: DARK, size: 16, allCaps: true })] })] })) })
  const body = rows.map((r) => new TableRow({ children: r.map((c, i) => new TableCell({ width: { size: widths[i], type: WidthType.PERCENTAGE }, margins: { top: 36, bottom: 36, left: 80, right: 80 }, children: [new Paragraph({ children: renderCell(c, i) })] })) }))
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: [head, ...body] })
}
function renderCell(c, i) {
  const s = String(c)
  if (i === 0) return [new TextRun({ text: s, font: 'Consolas', size: 16, color: INK, bold: true })]
  return [new TextRun({ text: s, color: MUTED, size: 16 })]
}

const doc = []
doc.push(
  new Paragraph({ spacing: { before: 1500, after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Revenue Retention Engine', bold: true, color: DARK, size: 56 })] }),
  new Paragraph({ spacing: { before: 100, after: 40 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Mock Data Model & Data Dictionary', color: BRAND, size: 30, bold: true })] }),
  new Paragraph({ spacing: { after: 500 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'U.S. OEM dealership service-retention · 40-dealer network · flagship 18,000 customers', italics: true, color: MUTED, size: 20 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${TABLES.length} tables · ${grand.toLocaleString()} rows`, color: MUTED, size: 20 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Grounded in the Service-Retention Segmentation Model & Top 10 U.S. Dealership Service Retention Studies', color: MUTED, size: 18 })] }),
  pb(),
)

doc.push(H1('1. Design principles'))
;[
  '**Two-axis tagging.** Every customer gets a lifecycle stage and a specific root-cause segment — kept separate so two customers with the same risk get different, relevant treatments.',
  '**Who / why / what are separate.** retention_risk_score = who may leave; root_cause_id / reason_code = why; recommended_treatment_id + playbook = what to do.',
  '**Stage → Segment → Root cause → Playbook → Treatment.** Treatments are never chosen straight from a stage; the root cause fires one of 8 journey playbooks.',
  '**Eligibility & suppression first.** Consent, ownership validity, contact caps and suppression gate every action.',
  '**Canonical events.** A single event stream materializes the 12 canonical events the engine reacts to.',
  '**Study-grounded economics.** Expected lifetime service value is seeded from the studies (about $12,398 lost when a buyer services elsewhere).',
].forEach((t) => doc.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: P(t).options ? [] : P(t).root ? [] : undefined ? [] : (() => { const parts = String(t).split(/(\*\*[^*]+\*\*)/g).filter(Boolean); return parts.map((p) => p.startsWith('**') ? new TextRun({ text: p.slice(2, -2), bold: true, color: INK, size: 19 }) : new TextRun({ text: p, color: INK, size: 19 })) })() })))

doc.push(H1('2. The 8 model layers'))
doc.push(tbl(['Layer', 'Tables that carry it'], [
  ['Eligibility', 'customer (consent, suppression, contact cap), vehicle (ownership status)'],
  ['Ownership / service lifecycle', 'dim_stage, vehicle (delivery, warranty, comp maintenance)'],
  ['Service behavior', 'repair_order, customer_features (recency, frequency, monetary, provider)'],
  ['Operational experience', 'appointment (lead time, wait, parts delay), repair_order.fixed_first_time_flag'],
  ['Customer perception', 'survey_response (CSI/NPS, fairness), complaint'],
  ['Retention risk', 'customer_retention_score.retention_risk_score / risk_tier / churn_probability'],
  ['Root cause', 'dim_root_cause, customer_retention_score.root_cause_id / reason_code'],
  ['Treatment', 'dim_treatment, dim_journey_playbook, customer_retention_score.recommended_treatment_id'],
], [30, 70]))

doc.push(H1('3. Table catalog'))
for (const g of Object.keys(GROUPS)) {
  doc.push(H2(GROUPS[g]))
  doc.push(tbl(['Table', 'Rows', 'Description'], TABLES.filter((x) => x.group === g).map((t) => [t.name, (manifest[t.name] ?? 0).toLocaleString(), t.desc]), [26, 12, 62]))
  doc.push(spacer())
}
doc.push(pb())

doc.push(H1('4. Field dictionary'))
for (const g of Object.keys(GROUPS)) {
  doc.push(H2(GROUPS[g]))
  for (const t of TABLES.filter((x) => x.group === g)) {
    doc.push(H3(`${t.name}  ·  ${(manifest[t.name] ?? 0).toLocaleString()} rows`))
    doc.push(P(t.desc))
    doc.push(tbl(['Field', 'Type', 'Description'], t.fields.map((f) => [f[0], f[1], f[2]]), [26, 14, 60]))
    doc.push(spacer())
  }
}
doc.push(pb())

doc.push(H1('5. Segmentation reference'))
doc.push(P('Stage → segment → reason → treatment → playbook (from the Service-Retention Segmentation Model).'))
doc.push(tbl(['Segment', 'Stage', 'Root cause', 'Treatment', 'Playbook'], segs.map((s) => [s.segment_name, stages[s.stage_id], rcs[s.root_cause_id], trs[s.treatment_id], pbs[s.playbook_id]]), [26, 18, 18, 18, 20]))

doc.push(H1('6. Decisioning-flow mapping'))
doc.push(tbl(['Step (studies 10-step flow)', 'Backed by'], [
  ['1. Verify customer & vehicle', 'customer (consent), vehicle.ownership_status_id'],
  ['2. Detect service event', 'event / dim_event_type'],
  ['3. Apply safety & suppression', 'customer.suppression_flag, complaint.status = Open'],
  ['4. Estimate retention risk', 'customer_retention_score.retention_risk_score'],
  ['5. Diagnose reason', 'customer_retention_score.root_cause_id / reason_code'],
  ['6. Check operational feasibility', 'appointment, dim_dealer (bays, mobile, EV cert)'],
  ['7. Select next-best treatment', 'recommended_treatment_id, dim_treatment'],
  ['8. Activate journey', 'campaign, communication, dim_journey_playbook'],
  ['9. Exit on outcome', 'event (service_booked / repair_order_completed / ownership_changed)'],
  ['10. Measure incremental retention', 'fact_retention_metric, fact_dealer_retention_kpi'],
], [42, 58]))

const document = new Document({
  creator: 'Revenue Retention Engine', title: 'Revenue Retention Engine — Data Model & Dictionary',
  styles: { default: { document: { run: { font: 'Calibri', size: 20, color: INK } } } },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1000, bottom: 1000, left: 1080, right: 1080 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Revenue Retention Engine — Data Dictionary · Page ', color: MUTED, size: 16 }), new TextRun({ children: [PageNumber.CURRENT], color: MUTED, size: 16 })] })] }) },
    children: doc,
  }],
})
const buf = await Packer.toBuffer(document)
fs.writeFileSync('data_model/Revenue_Retention_Data_Model_Dictionary.docx', buf)
console.log('Wrote data_model/Revenue_Retention_Data_Model_Dictionary.docx', (buf.length / 1024).toFixed(0), 'KB')
