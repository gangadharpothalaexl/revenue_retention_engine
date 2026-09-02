import React, { useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  LineChart, Legend as RLegend,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs } from '../components/ui.jsx'
import { HeatGrid, VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  drivers, complaintThemes, heatModels, heatIssues, repeatHeatmap,
  dealerActions, kanbanColumns, rootCauseReduction, customers,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtMoneyFull, fmtPct } from '../lib/format.js'

const SUB = [
  { key: 'overview', label: 'Driver Overview' },
  { key: 'complaint', label: 'Complaint & Sentiment' },
  { key: 'repeat', label: 'Repeat Repair / Comebacks' },
  { key: 'board', label: 'Dealer Action Board', count: dealerActions.filter((a) => a.status !== 'Done').length },
]

export default function DriverAnalysis({ filters, toast }) {
  const [sub, setSub] = useState('overview')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'overview' && <Overview />}
      {sub === 'complaint' && <Complaint />}
      {sub === 'repeat' && <Repeat />}
      {sub === 'board' && <Board toast={toast} />}
    </>
  )
}

function Overview() {
  const total = drivers.reduce((s, d) => s + d.atRisk, 0)
  let cum = 0
  const pareto = drivers.map((d) => { cum += d.atRisk; return { name: d.driver, atRisk: d.atRisk, cumPct: Math.round((cum / total) * 100) } })
  const catColors = { 'Customer behavior': '#2a78d6', 'Service quality': '#e34948', 'Process': '#eda100', 'Sales process': '#1baf7a', 'Data': '#4a3aa7' }
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Root Causes Tracked" icon="🔍" value={drivers.length} accent="var(--series-1)" foot="driving leakage" />
        <Kpi label="Top Driver Impact" icon="⚠️" value={fmtMoney(drivers[0].atRisk)} accent="var(--status-critical)" foot={drivers[0].driver} />
        <Kpi label="Affected Customers" icon="👥" value={fmtInt(drivers.reduce((s, d) => s + d.customers, 0))} accent="var(--status-warning)" foot="across all drivers" />
        <Kpi label="Process-Driven Share" icon="🏭" value="41%" accent="var(--series-2)" foot="dealer-fixable vs behavior" />
      </div>

      <Card title="Root Cause Pareto" sub="A few causes drive the majority of revenue leakage — bars = impact, line = cumulative %" className="mt">
        <ResponsiveContainer width="100%" height={330}>
          <ComposedChart data={pareto} margin={{ left: 6, right: 12, top: 8, bottom: 8 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="name" {...AXIS} interval={0} angle={-16} textAnchor="end" height={90} fontSize={10} />
            <YAxis yAxisId="left" {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={48} />
            <YAxis yAxisId="right" orientation="right" {...AXIS} tickFormatter={(v) => v + '%'} width={40} domain={[0, 100]} />
            <Tooltip content={<ParetoTip />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
            <Bar yAxisId="left" dataKey="atRisk" name="Revenue at risk" radius={[4, 4, 0, 0]}>
              {pareto.map((d, i) => <Cell key={i} fill={catColors[drivers[i].category] || '#2a78d6'} />)}
            </Bar>
            <Line yAxisId="right" type="monotone" dataKey="cumPct" name="Cumulative %" stroke="#0f1216" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="legend" style={{ marginTop: 4 }}>
          {Object.entries(catColors).map(([k, v]) => <span key={k} className="legend-item"><span className="legend-swatch" style={{ background: v }} />{k}</span>)}
        </div>
      </Card>

      <Card title="Driver Detail" sub="Impact linkage — root cause connected to revenue, customers, and category" className="mt">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Root Cause / Driver</th><th>Category</th><th className="num">Affected Customers</th><th className="num">Revenue at Risk</th><th className="num">Share</th></tr></thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.driver}>
                  <td className="cell-strong">{d.driver}</td>
                  <td><Badge dot={catColors[d.category]} kind="neutral">{d.category}</Badge></td>
                  <td className="num mono">{fmtInt(d.customers)}</td>
                  <td className="num mono">{fmtMoney(d.atRisk)}</td>
                  <td className="num mono">{fmtPct(d.atRisk / total, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function ParetoTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="viz-tooltip">
      <div className="tt-title">{label}</div>
      {payload.map((p, i) => (
        <div className="tt-row" key={i}><span className="tt-key"><span className="tt-swatch" style={{ background: p.color || p.stroke }} />{p.name}</span>
          <span className="tt-val">{p.dataKey === 'cumPct' ? p.value + '%' : fmtMoneyFull(p.value)}</span></div>
      ))}
    </div>
  )
}

function Complaint() {
  const maxTheme = Math.max(...complaintThemes.map((t) => t.count))
  const detractors = customers.filter((c) => c.nps <= 4).length
  const sentiment = [
    { name: 'Service speed', pos: 42, neg: 58 },
    { name: 'Repair quality', pos: 55, neg: 45 },
    { name: 'Pricing', pos: 38, neg: 62 },
    { name: 'Advisor', pos: 61, neg: 39 },
    { name: 'Facility', pos: 74, neg: 26 },
  ]
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Complaint Volume" icon="📣" value={fmtInt(complaintThemes.reduce((s, t) => s + t.count, 0))} accent="var(--status-critical)" trend="+28%" trendDir="down" foot="vs 30-day baseline" />
        <Kpi label="Detractors (NPS ≤ 4)" icon="😠" value={fmtInt(detractors)} accent="var(--status-serious)" foot="need service recovery" />
        <Kpi label="Detractor Response Time" icon="⏱️" value="19" unit="h" accent="var(--status-warning)" trend="target 24h" trendDir="up" foot="avg follow-up speed" />
        <Kpi label="Complaint Resolution" icon="✅" value="76" unit="%" accent="var(--status-good)" trend="+9pp" trendDir="up" foot="closed within SLA" />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Complaint Theme Cloud" sub="Top feedback themes from complaints, advisor notes & survey verbatims (NLP clustered)">
          <div className="cloud" style={{ minHeight: 200, alignContent: 'center' }}>
            {complaintThemes.map((t) => {
              const size = 13 + (t.count / maxTheme) * 26
              const intensity = t.count / maxTheme
              return <span key={t.theme} className="cloud-word" style={{ fontSize: size, color: `rgba(208,59,59,${0.45 + intensity * 0.55})` }} title={`${t.count} mentions`}>{t.theme}</span>
            })}
          </div>
        </Card>
        <Card title="Complaint Categories" sub="By mention volume">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {[...complaintThemes].sort((a, b) => b.count - a.count).slice(0, 8).map((t) => (
              <div key={t.theme} className="row between" style={{ padding: '5px 0' }}>
                <span className="tiny flex1">{t.theme}</span>
                <div className="cellbar" style={{ width: 90 }}><span style={{ width: (t.count / maxTheme) * 100 + '%', background: 'var(--status-serious)' }} /></div>
                <b className="mono tiny" style={{ width: 34, textAlign: 'right' }}>{t.count}</b>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Sentiment by Category" sub="Positive vs negative sentiment share across experience themes" className="mt">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sentiment.map((s) => (
            <div key={s.name}>
              <div className="row between" style={{ marginBottom: 3 }}><span style={{ fontSize: 12.5, fontWeight: 600 }}>{s.name}</span><span className="tiny muted">{s.pos}% positive</span></div>
              <div style={{ display: 'flex', height: 20, borderRadius: 5, overflow: 'hidden', gap: 2 }}>
                <div style={{ width: s.pos + '%', background: 'var(--status-good)' }} />
                <div style={{ width: s.neg + '%', background: 'var(--status-critical)' }} />
              </div>
            </div>
          ))}
        </div>
        <div className="legend"><span className="legend-item"><span className="legend-swatch" style={{ background: 'var(--status-good)' }} />Positive</span><span className="legend-item"><span className="legend-swatch" style={{ background: 'var(--status-critical)' }} />Negative</span></div>
      </Card>
    </>
  )
}

function Repeat() {
  const repeatCust = customers.filter((c) => c.repeatRepair).length
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Repeat Repair Rate" icon="🔁" value="6.1" unit="%" accent="var(--status-serious)" trend="target < 5%" trendDir="down" foot="of total repair orders" />
        <Kpi label="First-Time Fix Rate" icon="🎯" value="88.4" unit="%" accent="var(--status-good)" trend="+2.1pp" trendDir="up" foot="no repeat for same issue" />
        <Kpi label="Repeat Repair Customers" icon="👥" value={fmtInt(repeatCust)} accent="var(--status-warning)" foot="flagged for review" />
        <Kpi label="Hotspot" icon="🔥" value="Silverado" accent="var(--status-critical)" foot="Brakes · 2021–2022" />
      </div>

      <Card title="Repeat Repair Heatmap" sub="Repeat-repair rate (%) by model × issue — darker = higher comeback rate" className="mt">
        <HeatGrid rows={heatModels} cols={heatIssues} data={repeatHeatmap} accessor={(d) => d.rate} fmt={(v) => v.toFixed(1)} hue="208,59,59" />
        <div className="legend" style={{ marginTop: 12 }}>
          <span className="tiny muted">Low</span>
          <div style={{ width: 120, height: 10, borderRadius: 5, background: 'linear-gradient(90deg, rgba(208,59,59,0.12), rgba(208,59,59,0.95))' }} />
          <span className="tiny muted">High</span>
        </div>
      </Card>

      <div className="grid grid-2 mt">
        <Card title="Repeat Repair by Service Line" sub="Where comebacks concentrate">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {[
              { line: 'Brakes', rate: 11.2 }, { line: 'Electrical', rate: 8.4 }, { line: 'Engine', rate: 6.9 },
              { line: 'HVAC', rate: 5.1 }, { line: 'Transmission', rate: 4.7 }, { line: 'Suspension', rate: 3.8 },
            ].map((s) => (
              <div key={s.line} className="row between" style={{ padding: '6px 0' }}>
                <span className="flex1" style={{ fontSize: 12.5 }}>{s.line}</span>
                <div className="cellbar" style={{ width: 130 }}><span style={{ width: (s.rate / 12) * 100 + '%', background: s.rate > 8 ? 'var(--status-critical)' : 'var(--status-warning)' }} /></div>
                <b className="mono tiny" style={{ width: 44, textAlign: 'right' }}>{s.rate}%</b>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Technician Pattern" sub="First-time-fix by technician team">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {[
              { t: 'Team A (Torres)', ftf: 92 }, { t: 'Team B (Reed)', ftf: 89 }, { t: 'Team C (Nakamura)', ftf: 85 },
              { t: 'Team D (Osei)', ftf: 81 }, { t: 'Team E (Kelly)', ftf: 79 },
            ].map((s) => (
              <div key={s.t} className="row between" style={{ padding: '6px 0' }}>
                <span className="flex1" style={{ fontSize: 12.5 }}>{s.t}</span>
                <div className="cellbar" style={{ width: 130 }}><span style={{ width: s.ftf + '%', background: s.ftf >= 88 ? 'var(--status-good)' : 'var(--status-warning)' }} /></div>
                <b className="mono tiny" style={{ width: 44, textAlign: 'right' }}>{s.ftf}%</b>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

function Board({ toast }) {
  const [actions, setActions] = useState(dealerActions)
  const move = (id, dir) => {
    setActions((prev) => prev.map((a) => {
      if (a.id !== id) return a
      const idx = kanbanColumns.indexOf(a.status)
      const next = Math.max(0, Math.min(kanbanColumns.length - 1, idx + dir))
      return { ...a, status: kanbanColumns[next] }
    }))
  }
  const openImpact = actions.filter((a) => a.status !== 'Done').reduce((s, a) => s + a.impact, 0)
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Open Dealer Actions" icon="📋" value={actions.filter((a) => a.status !== 'Done').length} accent="var(--status-warning)" foot="corrective actions in flight" />
        <Kpi label="Revenue Under Action" icon="💰" value={fmtMoney(openImpact)} accent="var(--status-critical)" foot="impact being addressed" />
        <Kpi label="Blocked" icon="🚧" value={actions.filter((a) => a.status === 'Blocked').length} accent="var(--status-serious)" foot="need escalation" />
        <Kpi label="Completed" icon="✅" value={actions.filter((a) => a.status === 'Done').length} accent="var(--status-good)" foot="validated & closed" />
      </div>

      <Card title="Dealer Action Board" sub="Corrective actions — drag through Open → In Progress → Blocked → Done (use arrows)" className="mt"
        tools={<button className="btn sm primary" onClick={() => toast.show('New dealer corrective action created')}>+ Create Action</button>}>
        <div className="kanban">
          {kanbanColumns.map((col) => {
            const items = actions.filter((a) => a.status === col)
            return (
              <div key={col} className="kanban-col">
                <div className="kanban-col-head">
                  <span>{col}</span>
                  <span className="badge neutral">{items.length}</span>
                </div>
                {items.map((a) => (
                  <div key={a.id} className="kanban-card">
                    <div className="kc-title">{a.title}</div>
                    <div className="tiny muted" style={{ marginBottom: 6 }}>{a.owner}</div>
                    <div className="row between" style={{ marginBottom: 8 }}>
                      <Badge kind={a.priority === 'High' ? 'critical' : a.priority === 'Medium' ? 'warning' : 'neutral'}>{a.priority}</Badge>
                      <span className="tiny mono">{fmtMoney(a.impact)}</span>
                    </div>
                    <div className="kc-meta">
                      <span>📅 {a.due.slice(5)}</span>
                      <span className="row" style={{ gap: 4 }}>
                        <button className="btn sm ghost" style={{ padding: '0 6px', height: 24 }} disabled={col === kanbanColumns[0]} onClick={() => move(a.id, -1)}>←</button>
                        <button className="btn sm ghost" style={{ padding: '0 6px', height: 24 }} disabled={col === 'Done'} onClick={() => move(a.id, 1)}>→</button>
                      </span>
                    </div>
                  </div>
                ))}
                {items.length === 0 && <div className="empty tiny" style={{ padding: 16 }}>None</div>}
              </div>
            )
          })}
        </div>
      </Card>

      <Card title="Before / After — Root Cause Reduction" sub="Service quality improving after dealer corrective actions" className="mt">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={rootCauseReduction} margin={{ left: 6, right: 8, top: 8 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="month" {...AXIS} />
            <YAxis {...AXIS} width={40} tickFormatter={(v) => v + '%'} />
            <Tooltip content={<VizTooltip fmt={(v) => v + '%'} />} />
            <RLegend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="repeatRepair" name="Repeat repair %" stroke="#e34948" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="complaints" name="Complaints /100" stroke="#eda100" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </>
  )
}
