import React, { useState, useMemo } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, Treemap,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs, Drawer, Meter, tierKind } from '../components/ui.jsx'
import { Donut, VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  KPI, SEGMENTS, segmentStats, customers, coverageWaterfall, channelMix,
  dataQualityIssues, segmentMovement, segName, segColor,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtPct } from '../lib/format.js'

const SUB = [
  { key: 'universe', label: 'Customer Universe' },
  { key: 'profile', label: 'Customer 360 Profile' },
  { key: 'segmentation', label: 'Lifecycle Segmentation' },
  { key: 'quality', label: 'Data Quality & Validation' },
]

export default function Customer360({ filters, toast }) {
  const [sub, setSub] = useState('universe')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'universe' && <Universe filters={filters} />}
      {sub === 'profile' && <Profiles filters={filters} toast={toast} />}
      {sub === 'segmentation' && <Segmentation />}
      {sub === 'quality' && <Quality toast={toast} />}
    </>
  )
}

/* ---------------- Customer Universe ---------------- */
function Universe({ filters }) {
  const maxCount = Math.max(...segmentStats.map((s) => s.count))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Total Managed Customers" icon="👥" value={fmtInt(KPI.managedCustomers)} accent="var(--series-1)" foot="active after dedupe & eligibility" />
        <Kpi label="Segmented Customers" icon="🧩" value={fmtInt(KPI.segmented)} accent="var(--series-3)" foot="one primary segment each" />
        <Kpi label="Unclassified" icon="✅" value={KPI.unclassified} accent="var(--status-good)" trend="0 missed" trendDir="flat" foot="coverage complete" />
        <Kpi label="Coverage Rate" icon="🎯" value="100" unit="%" accent="var(--status-good)" trend="target met" trendDir="up" />
      </div>

      <Card title="Segmentation Grid" sub="Every one of 18,000 customers assigned to exactly one primary lifecycle segment" className="mt">
        <div className="grid grid-4" style={{ gap: 12 }}>
          {segmentStats.map((s) => (
            <button key={s.key} className="card pointer" style={{ boxShadow: 'none', border: '1px solid var(--border)', textAlign: 'left', background: 'var(--surface-1)' }}
              onClick={() => filters.setActive('risk')}>
              <div style={{ padding: 14 }}>
                <div className="row between">
                  <span className="tag-ico" style={{ background: s.hex + '22', fontSize: 16 }}>{s.icon}</span>
                  <span className="badge neutral">{fmtPct(s.pctOfBase, 1)}</span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 10, letterSpacing: '-0.02em' }}>{fmtInt(s.count)}</div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 1 }}>{s.name}</div>
                <div className="mt" style={{ marginTop: 8 }}><Meter value={(s.count / maxCount) * 100} color={s.hex} height={6} /></div>
                <div className="tiny muted" style={{ marginTop: 8, lineHeight: 1.35 }}>{s.treatment}</div>
              </div>
            </button>
          ))}
          <div className="card" style={{ boxShadow: 'none', border: '1px dashed var(--border-strong)', background: 'var(--surface-2)' }}>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%' }}>
              <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{fmtInt(KPI.segmented)}</div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>Total Segmented</div>
              <div className="tiny muted" style={{ marginTop: 6 }}>Coverage = Segmented ÷ Managed = <b>100%</b>. No customer missed, no wrong outreach.</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-2 mt">
        <Card title="Customer Coverage Waterfall" sub="From raw DMS records to managed customers">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={coverageWaterfall} margin={{ left: 6, right: 8, top: 8 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="stage" {...AXIS} interval={0} angle={-12} textAnchor="end" height={56} fontSize={10} />
              <YAxis {...AXIS} tickFormatter={(v) => fmtInt(v)} width={52} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtInt(v)} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {coverageWaterfall.map((d, i) => <Cell key={i} fill={i === coverageWaterfall.length - 1 ? '#1baf7a' : '#86b6ef'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Contactability by Channel" sub="Reachability across the managed base">
          <Donut data={channelMix} centerTop={fmtPct(KPI.validContactRate, 0)} centerBottom="reachable" fmt={(v) => fmtInt(v)} />
          <div className="legend" style={{ justifyContent: 'center' }}>
            {channelMix.map((c) => <span key={c.name} className="legend-item"><span className="legend-swatch" style={{ background: c.color }} />{c.name}</span>)}
          </div>
        </Card>
      </div>
    </>
  )
}

/* ---------------- Customer 360 Profile ---------------- */
function Profiles({ filters, toast }) {
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)
  const [page, setPage] = useState(0)
  const PER = 12

  const filtered = useMemo(() => {
    let rows = customers
    if (filters.segFilter !== 'all') rows = rows.filter((c) => c.seg === filters.segFilter)
    if (filters.riskFilter !== 'all') rows = rows.filter((c) => c.tier === filters.riskFilter)
    if (q.trim()) {
      const s = q.toLowerCase()
      rows = rows.filter((c) => c.name.toLowerCase().includes(s) || c.id.toLowerCase().includes(s) || c.vin.toLowerCase().includes(s) || c.model.toLowerCase().includes(s))
    }
    return rows
  }, [q, filters.segFilter, filters.riskFilter])

  const pageRows = filtered.slice(page * PER, page * PER + PER)
  const pages = Math.ceil(filtered.length / PER)

  return (
    <>
      <Card title="Customer 360 Profile" sub={`${fmtInt(filtered.length)} customers match — search identity, VIN, or vehicle`}
        tools={<input className="input" style={{ width: 260 }} placeholder="🔎 Search name, ID, VIN, model…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} />}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Customer</th><th>Vehicle</th><th>Segment</th><th>Risk</th><th className="num">Score</th><th className="num">Revenue at Risk</th><th>Channel</th><th></th></tr></thead>
            <tbody>
              {pageRows.map((c) => (
                <tr key={c.id} className="clickable" onClick={() => setSelected(c)}>
                  <td><div className="cell-strong">{c.name}</div><div className="tiny muted mono">{c.id}</div></td>
                  <td>{c.year} {c.model}<div className="tiny muted mono">{c.vin.slice(0, 11)}…</div></td>
                  <td><Badge dot={segColor(c.seg)} kind="neutral">{segName(c.seg)}</Badge></td>
                  <td><Badge kind={tierKind(c.tier)}>{c.tier}</Badge></td>
                  <td className="num mono">{c.score}</td>
                  <td className="num mono">{fmtMoney(c.atRisk)}</td>
                  <td>{c.channel === 'None' ? <span className="badge critical">Unreachable</span> : c.channel}</td>
                  <td className="right"><span className="muted">›</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="row between" style={{ marginTop: 12 }}>
            <span className="tiny muted">Page {page + 1} of {pages}</span>
            <div className="row gap-sm">
              <button className="btn sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Prev</button>
              <button className="btn sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next →</button>
            </div>
          </div>
        )}
      </Card>

      <ProfileDrawer customer={selected} onClose={() => setSelected(null)} filters={filters} toast={toast} />
    </>
  )
}

function ProfileDrawer({ customer, onClose, filters, toast }) {
  if (!customer) return null
  const c = customer
  const timeline = [
    { date: 'Aug 2026', title: c.rec, desc: 'Recommended next best action', color: 'var(--brand)' },
    { date: `${Math.round(c.lastVisitDays / 30)} mo ago`, title: 'Last service visit', desc: `${c.model} · RO closed`, color: 'var(--series-3)' },
    c.openComplaint && { date: '3 mo ago', title: 'Complaint logged', desc: c.reason, color: 'var(--status-critical)' },
    c.repeatRepair && { date: '4 mo ago', title: 'Repeat repair detected', desc: 'Same-issue return visit', color: 'var(--status-serious)' },
    { date: `${c.year}`, title: 'Vehicle purchased', desc: `${c.year} ${c.model}`, color: 'var(--series-7)' },
  ].filter(Boolean)

  const field = (k, v) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--grid)' }}>
      <span className="tiny muted" style={{ fontWeight: 600 }}>{k}</span>
      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{v}</span>
    </div>
  )

  return (
    <Drawer open={!!customer} onClose={onClose} title={c.name} sub={`${c.id} · ${segName(c.seg)}`}
      footer={<div className="row gap-sm">
        <button className="btn primary flex1" onClick={() => { toast.show('Advisor follow-up task created'); onClose() }}>➕ Send to Advisor</button>
        <button className="btn" onClick={() => { filters.setActive('nba'); onClose() }}>View Recommendation →</button>
      </div>}>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12 }}>
          <div className="tiny muted" style={{ fontWeight: 700 }}>RISK SCORE</div>
          <div className="row" style={{ gap: 10, marginTop: 4 }}>
            <div style={{ fontSize: 26, fontWeight: 800 }}>{c.score}</div>
            <Badge kind={tierKind(c.tier)}>{c.tier}</Badge>
          </div>
          <div className="tiny muted" style={{ marginTop: 4 }}>Model confidence {fmtPct(c.confidence, 0)}</div>
        </div></div>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12 }}>
          <div className="tiny muted" style={{ fontWeight: 700 }}>REVENUE AT RISK</div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{fmtMoney(c.atRisk)}</div>
          <div className="tiny muted" style={{ marginTop: 4 }}>Recoverable {fmtMoney(c.recoverable)} · CLV {fmtMoney(c.clv)}</div>
        </div></div>
      </div>

      <div className="section-title" style={{ marginTop: 18 }}>Identity & Vehicle</div>
      <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: '4px 14px' }}>
        {field('Customer ID', c.id)}
        {field('VIN', c.vin)}
        {field('Vehicle', `${c.year} ${c.vehicle}`)}
        {field('City', c.city)}
        {field('Preferred channel', c.channel === 'None' ? 'Unreachable' : c.channel)}
        {field('Consent', c.consent ? '✅ Captured' : '❌ Missing')}
        {field('Contact valid', c.contactValid ? '✅ Yes' : '❌ No')}
      </div></div>

      <div className="section-title" style={{ marginTop: 18 }}>Experience</div>
      <div className="grid grid-3" style={{ gap: 10 }}>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12, textAlign: 'center' }}>
          <div className="tiny muted">NPS</div><div style={{ fontSize: 22, fontWeight: 800, color: c.nps >= 7 ? 'var(--status-good-text)' : 'var(--status-critical)' }}>{c.nps}</div></div></div>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12, textAlign: 'center' }}>
          <div className="tiny muted">CSI</div><div style={{ fontSize: 22, fontWeight: 800 }}>{c.csi}</div></div></div>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12, textAlign: 'center' }}>
          <div className="tiny muted">Last visit</div><div style={{ fontSize: 22, fontWeight: 800 }}>{Math.round(c.lastVisitDays / 30)}<span style={{ fontSize: 12 }}>mo</span></div></div></div>
      </div>

      <div className="section-title" style={{ marginTop: 18 }}>Customer Timeline</div>
      <div className="timeline">
        {timeline.map((t, i) => (
          <div className="tl-item" key={i}>
            <span className="tl-dot" style={{ background: t.color }} />
            <div className="tl-date">{t.date}</div>
            <div className="tl-title">{t.title}</div>
            <div className="tl-desc">{t.desc}</div>
          </div>
        ))}
      </div>
    </Drawer>
  )
}

/* ---------------- Lifecycle Segmentation ---------------- */
function Segmentation() {
  const treemapData = segmentStats.map((s) => ({ name: s.short, size: s.count, fill: s.hex }))
  const movementRules = [
    { from: 'Warranty / Free', to: 'First Paid Service Due', trigger: 'Warranty expiry approaching' },
    { from: 'First Paid', to: 'Healthy Regular', trigger: 'Paid service completed on cadence' },
    { from: 'Healthy Regular', to: 'Medium Risk', trigger: 'Visit frequency declines' },
    { from: 'Medium Risk', to: 'Lapsed / Dormant', trigger: 'No visit > 18 months' },
    { from: 'Lapsed / Dormant', to: 'Recovered', trigger: 'Win-back booking completed' },
    { from: 'Any', to: 'Quality Issue', trigger: 'Complaint or repeat repair logged' },
    { from: 'Any', to: 'Data Validation', trigger: 'Ownership / contact invalid' },
  ]
  return (
    <>
      <div className="grid grid-2-1">
        <Card title="Lifecycle Segment Mix" sub="Distribution of the managed base across primary segments">
          <ResponsiveContainer width="100%" height={300}>
            <Treemap data={treemapData} dataKey="size" stroke="var(--surface-1)" content={<TreeCell />} />
          </ResponsiveContainer>
        </Card>
        <Card title="Segment Sizes" sub="Ranked">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[...segmentStats].sort((a, b) => b.count - a.count).map((s) => (
              <div key={s.key} className="row between" style={{ padding: '7px 0', borderBottom: '1px solid var(--grid)' }}>
                <span className="row gap-sm"><span className="legend-swatch" style={{ background: s.hex }} />{s.short}</span>
                <b className="mono">{fmtInt(s.count)}</b>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Segment Movement Rules" sub="How a customer transitions between lifecycle segments over time" className="mt">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>From Segment</th><th></th><th>To Segment</th><th>Trigger</th></tr></thead>
            <tbody>
              {movementRules.map((r, i) => (
                <tr key={i}>
                  <td className="cell-strong">{r.from}</td>
                  <td className="muted">→</td>
                  <td className="cell-strong">{r.to}</td>
                  <td className="cell-muted">{r.trigger}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Segment Movement Flow" sub="Net customer flow between segments (last 90 days)" className="mt">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {segmentMovement.links.map((l, i) => {
            const from = segmentMovement.nodes[l.source].name
            const to = segmentMovement.nodes[l.target].name
            const max = Math.max(...segmentMovement.links.map((x) => x.value))
            return (
              <div key={i} className="row" style={{ gap: 12 }}>
                <span style={{ width: 130, fontSize: 12.5, fontWeight: 600, textAlign: 'right' }}>{from}</span>
                <div className="flex1" style={{ position: 'relative', height: 22, background: 'var(--surface-sunken)', borderRadius: 6 }}>
                  <div style={{ width: (l.value / max) * 100 + '%', height: '100%', background: to === 'Recovered' ? 'var(--status-good)' : 'var(--brand)', borderRadius: 6, opacity: 0.85 }} />
                </div>
                <span style={{ width: 130, fontSize: 12.5, fontWeight: 600 }}>{to}</span>
                <b className="mono" style={{ width: 44, textAlign: 'right' }}>{l.value}</b>
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}

function TreeCell({ x, y, width, height, name, size, root, index }) {
  const s = segmentStats[index]
  const fill = s ? s.hex : '#86b6ef'
  if (width < 0 || height < 0) return null
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={fill} stroke="var(--surface-1)" strokeWidth={2} rx={4} />
      {width > 66 && height > 40 && (
        <>
          <text x={x + 9} y={y + 22} fill="#fff" fontSize={12} fontWeight={700}>{name}</text>
          <text x={x + 9} y={y + 40} fill="#fff" fontSize={13} fontWeight={800} opacity={0.9}>{size?.toLocaleString?.()}</text>
        </>
      )}
    </g>
  )
}

/* ---------------- Data Quality & Validation ---------------- */
function Quality({ toast }) {
  const dqScore = 87
  const validationQueue = customers.filter((c) => c.seg === 'ownership' || c.duplicate || !c.contactValid).slice(0, 8)
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Data Quality Score" icon="🏅" value={dqScore} unit="/100" accent="var(--series-3)" trend="+3 pts" trendDir="up" foot="campaign-ready" />
        <Kpi label="Valid Contact Rate" icon="📞" value={fmtPct(KPI.validContactRate, 0)} accent="var(--series-1)" foot="usable channel on file" />
        <Kpi label="Duplicate Profiles" icon="👯" value={fmtInt(customers.filter((c) => c.duplicate).length)} accent="var(--status-warning)" foot="pending merge" />
        <Kpi label="Ownership Pending" icon="🪪" value={fmtInt(KPI.ownershipPending)} accent="var(--status-serious)" foot="validation required" />
      </div>

      <div className="grid grid-1-2 mt">
        <Card title="Data Quality Issues" sub="Blocking accurate targeting">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dataQualityIssues.map((d, i) => (
              <div key={i} className="row between" style={{ padding: '9px 0', borderBottom: '1px solid var(--grid)' }}>
                <span className="row gap-sm"><Badge kind={d.severity}>{d.severity}</Badge>{d.issue}</span>
                <b className="mono">{fmtInt(d.count)}</b>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Validation Queue" sub="Profiles routed to data quality — suppress wrong outreach until resolved"
          tools={<button className="btn sm primary" onClick={() => toast.show('Batch validation started for queued profiles')}>Run Validation Batch</button>}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Customer</th><th>Issue</th><th>Vehicle</th><th></th></tr></thead>
              <tbody>
                {validationQueue.map((c) => (
                  <tr key={c.id}>
                    <td><div className="cell-strong">{c.name}</div><div className="tiny muted mono">{c.id}</div></td>
                    <td>{c.duplicate ? <Badge kind="warning">Duplicate</Badge> : !c.contactValid ? <Badge kind="serious">Invalid contact</Badge> : <Badge kind="violet">Ownership</Badge>}</td>
                    <td className="tiny">{c.year} {c.model}</td>
                    <td className="right"><button className="btn sm" onClick={() => toast.show(`${c.name} sent to data steward`)}>Resolve</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  )
}
