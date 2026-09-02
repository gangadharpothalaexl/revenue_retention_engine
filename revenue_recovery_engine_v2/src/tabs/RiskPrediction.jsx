import React, { useState, useMemo } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  LineChart, Line, Legend as RLegend,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs, Drawer, Meter, tierKind } from '../components/ui.jsx'
import { Donut, VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  KPI, customers, riskCounts, riskDistribution, riskFeatures, revenueWeightedRisk,
  segmentStats, monthlyTrend, modelMetrics, segName, segColor,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtPct, fmtMoneyFull } from '../lib/format.js'

const SUB = [
  { key: 'overview', label: 'Risk Overview' },
  { key: 'queue', label: 'Customer Risk Queue' },
  { key: 'explain', label: 'Model Explanation' },
  { key: 'movement', label: 'Risk Movement' },
]

export default function RiskPrediction({ filters, toast }) {
  const [sub, setSub] = useState('overview')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'overview' && <Overview filters={filters} />}
      {sub === 'queue' && <Queue filters={filters} toast={toast} />}
      {sub === 'explain' && <Explain />}
      {sub === 'movement' && <Movement />}
    </>
  )
}

function Overview({ filters }) {
  const rwRisk = segmentStats.map((s) => ({ name: s.short, value: Math.round(s.atRisk * (s.avgScore / 100)), color: s.hex }))
    .sort((a, b) => b.value - a.value)
  const maxRw = Math.max(...rwRisk.map((r) => r.value))
  const topRisk = [...customers].filter((c) => c.tier === 'High').sort((a, b) => b.atRisk - a.atRisk).slice(0, 6)
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="High-Risk Customers" icon="🎯" value={fmtInt(riskCounts.High)} accent="var(--status-critical)" foot="above high-risk threshold" />
        <Kpi label="Revenue-Weighted Risk" icon="⚖️" value={fmtMoney(revenueWeightedRisk)} accent="var(--status-warning)" foot="risk × expected value" />
        <Kpi label="Avg Churn Probability" icon="📉" value={fmtPct(customers.reduce((s, c) => s + c.churn, 0) / customers.length, 0)} accent="var(--series-2)" foot="across managed base" />
        <Kpi label="Prediction Coverage" icon="🧮" value={fmtPct(modelMetrics.coverage, 1)} accent="var(--series-1)" foot={`confidence ${fmtPct(modelMetrics.confidence, 0)}`} />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Revenue-Weighted Risk Ranking" sub="Segments ranked by risk-weighted revenue exposure">
          <div style={{ paddingTop: 4 }}>
            {rwRisk.map((r) => <div key={r.name} className="rank-row">
              <div className="rank-label">{r.name}</div>
              <div className="rank-track"><div className="rank-fill" style={{ width: Math.max((r.value / maxRw) * 100, 3) + '%', background: r.color }} /></div>
              <div className="rank-val">{fmtMoney(r.value)}</div>
            </div>)}
          </div>
        </Card>
        <Card title="Risk Distribution" sub="Managed base by tier">
          <Donut data={riskDistribution} centerTop={fmtInt(riskCounts.High)} centerBottom="high risk" fmt={(v) => fmtInt(v)} />
          <div className="legend" style={{ justifyContent: 'center' }}>
            {riskDistribution.map((r) => <span key={r.name} className="legend-item"><span className="legend-swatch" style={{ background: r.color }} />{r.name} {fmtPct(r.value / riskCounts.total, 0)}</span>)}
          </div>
        </Card>
      </div>

      <Card title="Top High-Risk Customers" sub="Highest revenue exposure in the High tier" className="mt"
        tools={<button className="btn sm primary" onClick={() => filters.setActive('nba')}>Send queue to NBA →</button>}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Customer</th><th>Segment</th><th className="num">Score</th><th className="num">Churn</th><th className="num">Revenue at Risk</th><th>Reason</th></tr></thead>
            <tbody>
              {topRisk.map((c) => (
                <tr key={c.id}>
                  <td><div className="cell-strong">{c.name}</div><div className="tiny muted mono">{c.id}</div></td>
                  <td><Badge dot={segColor(c.seg)} kind="neutral">{segName(c.seg)}</Badge></td>
                  <td className="num mono cell-strong">{c.score}</td>
                  <td className="num mono">{fmtPct(c.churn, 0)}</td>
                  <td className="num mono">{fmtMoney(c.atRisk)}</td>
                  <td className="cell-muted tiny">{c.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function Queue({ filters, toast }) {
  const [selected, setSelected] = useState(null)
  const [acted, setActed] = useState({})
  const [sort, setSort] = useState('atRisk')
  const [page, setPage] = useState(0)
  const PER = 12

  const rows = useMemo(() => {
    let r = customers.filter((c) => c.tier !== 'Low')
    if (filters.segFilter !== 'all') r = r.filter((c) => c.seg === filters.segFilter)
    if (filters.riskFilter !== 'all') r = r.filter((c) => c.tier === filters.riskFilter)
    r = [...r].sort((a, b) => (sort === 'atRisk' ? b.atRisk - a.atRisk : sort === 'score' ? b.score - a.score : b.clv - a.clv))
    return r
  }, [filters.segFilter, filters.riskFilter, sort])

  const pageRows = rows.slice(page * PER, page * PER + PER)
  const pages = Math.ceil(rows.length / PER)
  const act = (id, kind, msg) => { setActed((a) => ({ ...a, [id]: kind })); toast.show(msg) }

  return (
    <>
      <div className="grid grid-4">
        <Kpi label="In Queue" icon="📋" value={fmtInt(rows.length)} accent="var(--series-1)" foot="high + medium risk" />
        <Kpi label="Revenue at Risk (queue)" icon="⚠️" value={fmtMoney(rows.reduce((s, c) => s + c.atRisk, 0))} accent="var(--status-critical)" foot="exposure in this view" />
        <Kpi label="Actioned" icon="✅" value={Object.keys(acted).length} accent="var(--status-good)" foot="this session" />
        <Kpi label="Avg Score" icon="🎯" value={rows.length ? Math.round(rows.reduce((s, c) => s + c.score, 0) / rows.length) : 0} accent="var(--status-warning)" foot="churn score" />
      </div>

      <Card title="Customer Risk Queue" sub="Prioritized customers with score, revenue at risk, reason, and recommended action" className="mt"
        tools={<div className="control" style={{ height: 32 }}>
          <span className="ctrl-label">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="atRisk">Revenue at Risk</option>
            <option value="score">Risk Score</option>
            <option value="clv">Customer Value</option>
          </select>
        </div>}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Customer</th><th>Segment</th><th className="num">Score</th><th className="num">Revenue at Risk</th><th>Reason</th><th>Recommended Action</th><th></th></tr></thead>
            <tbody>
              {pageRows.map((c) => (
                <tr key={c.id} className="clickable" onClick={() => setSelected(c)}>
                  <td><div className="cell-strong">{c.name}</div><div className="tiny muted mono">{c.id}</div></td>
                  <td><Badge dot={segColor(c.seg)} kind="neutral">{c.seg === 'quality' ? 'Quality' : segName(c.seg).split(' ')[0]}</Badge></td>
                  <td className="num"><span className="row" style={{ gap: 6, justifyContent: 'flex-end' }}><b className="mono">{c.score}</b><Badge kind={tierKind(c.tier)}>{c.tier[0]}</Badge></span></td>
                  <td className="num mono">{fmtMoney(c.atRisk)}</td>
                  <td className="cell-muted tiny">{c.reason}</td>
                  <td className="tiny">{c.rec}</td>
                  <td className="right" onClick={(e) => e.stopPropagation()}>
                    {acted[c.id] ? <Badge kind={acted[c.id] === 'approve' ? 'good' : acted[c.id] === 'hold' ? 'warning' : 'critical'}>{acted[c.id]}</Badge>
                      : <button className="btn sm" onClick={() => setSelected(c)}>Review</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="row between" style={{ marginTop: 12 }}>
            <span className="tiny muted">Page {page + 1} of {pages} · {fmtInt(rows.length)} customers</span>
            <div className="row gap-sm">
              <button className="btn sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Prev</button>
              <button className="btn sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next →</button>
            </div>
          </div>
        )}
      </Card>

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.name} sub={selected ? `${selected.id} · ${segName(selected.seg)} · Model confidence ${fmtPct(selected.confidence, 0)}` : ''}
        footer={selected && <div className="row gap-sm">
          <button className="btn success flex1" onClick={() => { act(selected.id, 'approve', `Action approved for ${selected.name}`); setSelected(null) }}>✓ Approve Action</button>
          <button className="btn" onClick={() => { act(selected.id, 'hold', `${selected.name} put on hold`); setSelected(null) }}>⏸ Hold</button>
          <button className="btn danger" onClick={() => { act(selected.id, 'exclude', `${selected.name} excluded`); setSelected(null) }}>Exclude</button>
        </div>}>
        {selected && <ExplainDrawer c={selected} onSendAdvisor={() => { toast.show('Advisor follow-up created'); setSelected(null) }} />}
      </Drawer>
    </>
  )
}

function ExplainDrawer({ c, onSendAdvisor }) {
  // per-customer feature attribution derived from segment + flags
  const feats = [
    { f: 'Days since last service', v: Math.min(0.34, c.lastVisitDays / 3000) },
    { f: 'Warranty expired', v: c.seg === 'lapsed' || c.seg === 'firstpaid' ? 0.19 : 0.05 },
    { f: 'Open complaint / detractor', v: c.openComplaint ? 0.22 : 0.03 },
    { f: 'Repeat repair', v: c.repeatRepair ? 0.16 : 0.02 },
    { f: 'Declining visit frequency', v: 0.08 + (c.score / 1000) },
  ].sort((a, b) => b.v - a.v)
  const max = Math.max(...feats.map((x) => x.v))
  return (
    <>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12 }}>
          <div className="tiny muted" style={{ fontWeight: 700 }}>CHURN SCORE</div>
          <div className="row" style={{ gap: 10, marginTop: 4 }}><div style={{ fontSize: 26, fontWeight: 800 }}>{c.score}</div><Badge kind={tierKind(c.tier)}>{c.tier}</Badge></div>
        </div></div>
        <div className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 12 }}>
          <div className="tiny muted" style={{ fontWeight: 700 }}>REVENUE AT RISK</div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{fmtMoney(c.atRisk)}</div>
        </div></div>
      </div>

      <div className="section-title" style={{ marginTop: 18 }}>Why this customer scored high (top features)</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {feats.map((f, i) => (
          <div key={i}>
            <div className="row between" style={{ marginBottom: 3 }}>
              <span style={{ fontSize: 12.5 }}>{f.f}</span>
              <b className="mono tiny">+{(f.v * 100).toFixed(0)}%</b>
            </div>
            <Meter value={(f.v / max) * 100} color="var(--status-critical)" height={7} />
          </div>
        ))}
      </div>

      <div className="section-title" style={{ marginTop: 18 }}>Reason codes</div>
      <div className="row wrap gap-sm">
        <Badge kind="critical">{c.reason}</Badge>
        {c.repeatRepair && <Badge kind="serious">Repeat repair</Badge>}
        {c.openComplaint && <Badge kind="warning">Open complaint</Badge>}
        {!c.contactValid && <Badge kind="neutral">Contactability decay</Badge>}
      </div>

      <div className="alert good" style={{ marginTop: 18 }}>
        <span className="a-ico">💡</span>
        <div className="a-body"><b>Recommended next best action</b><span>{c.rec} · Offer: {c.offer} · Channel: {c.channel === 'None' ? 'Phone (no digital channel)' : c.channel}</span></div>
      </div>
      <button className="btn mt" style={{ width: '100%' }} onClick={onSendAdvisor}>➕ Send to Advisor</button>
    </>
  )
}

function Explain() {
  const feats = [...riskFeatures].sort((a, b) => b.impact - a.impact)
  const max = Math.max(...feats.map((f) => f.impact))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Model AUC" icon="📐" value={modelMetrics.auc} accent="var(--series-1)" foot="discrimination quality" />
        <Kpi label="Precision" icon="🎯" value={fmtPct(modelMetrics.precision, 0)} accent="var(--series-3)" foot="of flagged, truly at risk" />
        <Kpi label="Recall" icon="🔎" value={fmtPct(modelMetrics.recall, 0)} accent="var(--series-4)" foot="of at-risk, caught" />
        <Kpi label="Avg Confidence" icon="✅" value={fmtPct(modelMetrics.confidence, 0)} accent="var(--status-good)" foot="prediction confidence" />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Feature Impact (SHAP-style)" sub="Top drivers pushing churn risk up (red) or down (green), across the model">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 6 }}>
            {feats.map((f) => (
              <div key={f.feature}>
                <div className="row between" style={{ marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{f.feature}</span>
                  <b className="mono tiny" style={{ color: f.dir === 'up' ? 'var(--status-critical)' : 'var(--status-good-text)' }}>{f.dir === 'up' ? '+' : '−'}{(f.impact * 100).toFixed(0)}%</b>
                </div>
                <Meter value={(f.impact / max) * 100} color={f.dir === 'up' ? 'var(--status-critical)' : 'var(--status-good)'} height={9} />
              </div>
            ))}
          </div>
        </Card>
        <Card title="How to read this" sub="Model explanation">
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Each bar shows how much a feature moves a customer's churn probability. <b>Red features push risk up</b> (recency of last service dominates), <b>green features pull it down</b> (loyalty engagement, recent positive CSI).
          </p>
          <div className="divider" />
          <div className="row wrap gap-sm">
            <Badge kind="critical">Recency</Badge>
            <Badge kind="critical">Warranty</Badge>
            <Badge kind="serious">Complaints</Badge>
            <Badge kind="warning">Repeat repair</Badge>
            <Badge kind="good">Loyalty</Badge>
          </div>
          <div className="alert good mt">
            <span className="a-ico">🧠</span>
            <div className="a-body"><b>Reason codes</b><span>Every model feature is mapped to a business-readable reason so advisors know exactly why a customer is flagged.</span></div>
          </div>
        </Card>
      </div>
    </>
  )
}

function Movement() {
  const movementUp = 312, movementDown = 486
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Risk Movement Up" icon="⬆️" value={`+${movementUp}`} accent="var(--status-critical)" trend="early warning" trendDir="down" foot="low/med → high (7d)" />
        <Kpi label="Risk Movement Down" icon="⬇️" value={`−${movementDown}`} accent="var(--status-good)" trend="treatment working" trendDir="up" foot="improved after action" />
        <Kpi label="Net Risk Change" icon="📊" value={`−${movementDown - movementUp}`} accent="var(--series-6)" foot="net customers improving" />
        <Kpi label="Churn Rate" icon="📉" value={fmtPct(monthlyTrend[monthlyTrend.length - 1].churn, 1)} accent="var(--series-2)" trend="7.2pp" trendDir="up" foot="reduced YTD" />
      </div>

      <div className="grid grid-2 mt">
        <Card title="Risk Trend" sub="High-risk customer count over 12 months">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} width={44} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtInt(v)} />} />
              <Line type="monotone" dataKey="riskCustomers" name="High-risk customers" stroke="#d03b3b" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Churn Probability Trend" sub="Average churn probability, declining as interventions land">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} width={44} tickFormatter={(v) => (v * 100).toFixed(0) + '%'} />
              <Tooltip content={<VizTooltip fmt={(v) => (v * 100).toFixed(1) + '%'} />} />
              <Line type="monotone" dataKey="churn" name="Avg churn probability" stroke="#eb6834" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Segment Transition — Before vs After Action" sub="Customers moving out of high-risk after treatment" className="mt">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={segmentStats.map((s) => ({ name: s.short, Before: s.high, After: Math.round(s.high * 0.62), color: s.hex }))} margin={{ left: 6, right: 8, top: 8 }} barGap={2}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="name" {...AXIS} interval={0} angle={-18} textAnchor="end" height={54} fontSize={10} />
            <YAxis {...AXIS} width={44} />
            <Tooltip content={<VizTooltip fmt={(v) => fmtInt(v)} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
            <RLegend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Before" fill="#d03b3b" radius={[4, 4, 0, 0]} />
            <Bar dataKey="After" fill="#0ca30c" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </>
  )
}
