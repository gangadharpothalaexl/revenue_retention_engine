import React, { useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend as RLegend,
  LineChart, Line, Area, AreaChart, Cell,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs, Alert, RankRow, useToast } from '../components/ui.jsx'
import { Funnel, Donut, VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  KPI, SEGMENTS, segmentStats, leakageFunnel, monthlyTrend, riskDistribution,
  opportunities, dealers, approvalQueue, priorityAlerts,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtMoneyFull } from '../lib/format.js'

const SUB = [
  { key: 'overview', label: 'Overview' },
  { key: 'benchmark', label: 'Dealer Benchmarking' },
  { key: 'approvals', label: 'Approval Queue', count: approvalQueue.length },
  { key: 'alerts', label: 'Priority Alerts', count: priorityAlerts.length },
]

export default function ExecutiveCommandCenter({ filters, toast }) {
  const [sub, setSub] = useState('overview')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'overview' && <Overview filters={filters} />}
      {sub === 'benchmark' && <Benchmark />}
      {sub === 'approvals' && <Approvals toast={toast} />}
      {sub === 'alerts' && <Alerts filters={filters} />}
    </>
  )
}

function Overview({ filters }) {
  const maxSeg = Math.max(...segmentStats.map((s) => s.atRisk))
  const segBars = segmentStats.map((s) => ({ name: s.short, 'Revenue at Risk': s.atRisk, Recoverable: s.recoverable, color: s.hex }))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Managed Customers" icon="👥" value={fmtInt(KPI.managedCustomers)} accent="var(--series-1)" trend="100% coverage" trendDir="flat" foot="0 unclassified" />
        <Kpi label="Revenue at Risk" icon="⚠️" value={fmtMoney(KPI.revenueAtRisk)} accent="var(--status-critical)" trend="4.1%" trendDir="down" foot="vs last period" />
        <Kpi label="Recoverable Revenue" icon="💰" value={fmtMoney(KPI.recoverableRevenue)} accent="var(--status-good)" trend={`${Math.round(KPI.recoverableRevenue / KPI.revenueAtRisk * 100)}% of risk`} trendDir="flat" foot="realistic target" />
        <Kpi label="Recovered (to date)" icon="✅" value={fmtMoney(KPI.recoveredRevenue)} accent="var(--series-6)" trend="18.4%" trendDir="up" foot={`ROI ${KPI.campaignRoi}x`} />
      </div>

      <div className="grid grid-4 mt">
        <Kpi label="High-Risk Customers" icon="🎯" value={fmtInt(KPI.highRisk)} accent="var(--status-warning)" foot="queued for action" />
        <Kpi label="Coverage Rate" icon="🧩" value="100" unit="%" accent="var(--series-3)" foot="every customer segmented" />
        <Kpi label="Net Recovery" icon="📈" value={fmtMoney(KPI.netRecovery)} accent="var(--series-7)" foot={`after ${fmtMoney(KPI.offerCost)} cost`} />
        <Kpi label="Retention Lift" icon="🔒" value={`+${(KPI.retentionLift * 100).toFixed(1)}`} unit="%" accent="var(--series-2)" trend="vs control" trendDir="up" />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Revenue Leakage Funnel" sub="From total service opportunity to recovered revenue">
          <Funnel data={leakageFunnel} fmt={fmtMoney} />
        </Card>
        <Card title="Risk Distribution" sub="Share of managed base by risk tier">
          <Donut data={riskDistribution} centerTop={fmtInt(KPI.managedCustomers)} centerBottom="customers" fmt={(v) => fmtInt(v)} />
          <div className="legend" style={{ justifyContent: 'center' }}>
            {riskDistribution.map((r) => (
              <span key={r.name} className="legend-item"><span className="legend-swatch" style={{ background: r.color }} />{r.name} · {fmtInt(r.value)}</span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-2 mt">
        <Card title="Revenue at Risk by Segment" sub="Which lifecycle segment leaks the most">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={segBars} margin={{ left: 6, right: 8, top: 8 }} barGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="name" {...AXIS} interval={0} angle={-18} textAnchor="end" height={54} />
              <YAxis {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={48} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtMoneyFull(v)} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
              <RLegend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Revenue at Risk" radius={[4, 4, 0, 0]}>
                {segBars.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
              <Bar dataKey="Recoverable" radius={[4, 4, 0, 0]} fill="#c3c2b7" fillOpacity={0.55} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Recovery Trend" sub="Recovered revenue over the last 12 months">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="recGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1baf7a" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#1baf7a" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={48} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtMoneyFull(v)} />} />
              <Area type="monotone" dataKey="recovered" name="Recovered" stroke="#1baf7a" strokeWidth={2.5} fill="url(#recGrad)" dot={false} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Top Recovery Opportunities" sub="Ranked by net recoverable revenue and urgency" className="mt"
        tools={<button className="btn sm" onClick={() => filters.setActive('leak')}>Open Leakage →</button>}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Opportunity</th><th className="num">Customers</th><th className="num">At Risk</th><th className="num">Recoverable</th><th className="num">Net Value</th><th>Urgency</th><th>Recommended Action</th></tr></thead>
            <tbody>
              {opportunities.slice(0, 5).map((o) => (
                <tr key={o.id}>
                  <td className="cell-strong">{o.name}</td>
                  <td className="num mono">{fmtInt(o.customers)}</td>
                  <td className="num mono">{fmtMoney(o.atRisk)}</td>
                  <td className="num mono">{fmtMoney(o.recoverable)}</td>
                  <td className="num mono cell-strong">{fmtMoney(o.net)}</td>
                  <td><Badge kind={o.urgency === 'High' ? 'critical' : o.urgency === 'Medium' ? 'warning' : 'good'}>{o.urgency}</Badge></td>
                  <td className="cell-muted">{o.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function Benchmark() {
  const maxLeak = Math.max(...dealers.map((d) => d.leakage))
  const sorted = [...dealers].sort((a, b) => a.rank - b.rank)
  const metrics = [
    { key: 'leakage', label: 'Leakage %', fmt: (v) => v.toFixed(2) + '%', invert: true },
    { key: 'recovery', label: 'Recovery %', fmt: (v) => v.toFixed(1) + '%', invert: false },
    { key: 'repeatRepair', label: 'Repeat Repair %', fmt: (v) => v.toFixed(1) + '%', invert: true },
    { key: 'csi', label: 'CSI', fmt: (v) => v, invert: false },
  ]
  const heatColor = (v, arr, invert) => {
    const lo = Math.min(...arr), hi = Math.max(...arr)
    let t = (v - lo) / (hi - lo || 1)
    if (invert) t = 1 - t
    const g = Math.round(120 + t * 40), r = Math.round(220 - t * 150)
    return `rgba(${r},${g},90,${0.18 + t * 0.55})`
  }
  return (
    <>
      <div className="grid grid-3">
        <Kpi label="ABC Chevrolet Rank" icon="🏅" value="#2" unit=" / 6" accent="var(--series-1)" foot="Central region network" />
        <Kpi label="Leakage vs Best" icon="📉" value="+0.38" unit="pp" accent="var(--status-warning)" foot="Metro Chevrolet leads at 2.42%" />
        <Kpi label="Recovery vs Network Avg" icon="📈" value="+2.5" unit="pp" accent="var(--status-good)" trend="above average" trendDir="up" />
      </div>

      <Card title="Dealer Ranking" sub="ABC Chevrolet compared against region / network" className="mt">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Rank</th><th>Dealer</th><th>Region</th><th className="num">Customers</th><th className="num">Leakage</th><th className="num">Recovery</th><th className="num">Complaints/100</th><th className="num">Repeat Repair</th><th className="num">CSI</th></tr></thead>
            <tbody>
              {sorted.map((d) => (
                <tr key={d.name} style={d.self ? { background: 'var(--brand-wash)' } : undefined}>
                  <td><Badge kind={d.rank <= 2 ? 'good' : d.rank <= 4 ? 'warning' : 'critical'}>#{d.rank}</Badge></td>
                  <td className="cell-strong">{d.name}{d.self && <span className="badge info" style={{ marginLeft: 8 }}>You</span>}</td>
                  <td className="cell-muted">{d.region}</td>
                  <td className="num mono">{fmtInt(d.customers)}</td>
                  <td className="num mono">{d.leakage.toFixed(2)}%</td>
                  <td className="num mono">{d.recovery.toFixed(1)}%</td>
                  <td className="num mono">{d.complaints.toFixed(1)}</td>
                  <td className="num mono">{d.repeatRepair.toFixed(1)}%</td>
                  <td className="num mono">{d.csi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Dealer Benchmark Heatmap" sub="Green = healthy, red = abnormal leakage or complaint risk" className="mt">
        <div style={{ overflowX: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: `160px repeat(${metrics.length}, 1fr)`, gap: 4, minWidth: 560 }}>
            <div />
            {metrics.map((m) => <div key={m.key} className="heat-axis" style={{ justifyContent: 'center' }}>{m.label}</div>)}
            {sorted.map((d) => (
              <React.Fragment key={d.name}>
                <div className="heat-axis">{d.self ? <b>{d.name}</b> : d.name}</div>
                {metrics.map((m) => {
                  const arr = dealers.map((x) => x[m.key])
                  return (
                    <div key={m.key} className="heat-cell" style={{ background: heatColor(d[m.key], arr, m.invert), color: 'var(--text-primary)' }}>
                      {m.fmt(d[m.key])}
                    </div>
                  )
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </Card>
    </>
  )
}

function Approvals({ toast }) {
  const [queue, setQueue] = useState(approvalQueue.map((q) => ({ ...q, state: 'pending' })))
  const act = (id, state, msg) => {
    setQueue((q) => q.map((x) => (x.id === id ? { ...x, state } : x)))
    toast.show(msg)
  }
  const pending = queue.filter((q) => q.state === 'pending')
  const totalExpected = pending.reduce((s, q) => s + q.expected, 0)
  return (
    <>
      <div className="grid grid-3">
        <Kpi label="Pending Approvals" icon="⏳" value={pending.length} accent="var(--status-warning)" foot="awaiting executive decision" />
        <Kpi label="Expected Recovery (pending)" icon="💰" value={fmtMoney(totalExpected)} accent="var(--status-good)" foot="if all approved" />
        <Kpi label="Total Campaign Cost" icon="🧾" value={fmtMoney(pending.reduce((s, q) => s + q.cost, 0))} accent="var(--series-2)" foot="offer + outreach" />
      </div>
      <Card title="Executive Approval Queue" sub="Campaign approvals, goodwill exceptions, and service-quality escalations" className="mt">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {queue.map((q) => (
            <div key={q.id} className="row between" style={{ padding: '12px 14px', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', background: q.state !== 'pending' ? 'var(--surface-2)' : 'var(--surface-1)', opacity: q.state !== 'pending' ? 0.75 : 1 }}>
              <div className="row" style={{ gap: 14 }}>
                <span className="tag-ico" style={{ background: 'var(--brand-wash)' }}>{q.type === 'Campaign' ? '📣' : q.type === 'Goodwill' ? '🎁' : '🚩'}</span>
                <div>
                  <div className="row gap-sm">
                    <b style={{ fontSize: 13.5 }}>{q.title}</b>
                    <Badge kind="neutral">{q.id}</Badge>
                    <Badge kind={q.urgency === 'High' ? 'critical' : 'warning'}>{q.urgency}</Badge>
                  </div>
                  <div className="tiny muted" style={{ marginTop: 3 }}>
                    {fmtInt(q.customers)} customers · Expected {fmtMoney(q.expected)} · Cost {fmtMoney(q.cost)} · {q.requestedBy} · {q.age} ago
                  </div>
                </div>
              </div>
              <div className="row gap-sm">
                {q.state === 'pending' ? (
                  <>
                    <button className="btn sm success" onClick={() => act(q.id, 'approved', `Approved: ${q.title}`)}>Approve</button>
                    <button className="btn sm" onClick={() => act(q.id, 'held', `On hold: ${q.title}`)}>Hold</button>
                    <button className="btn sm danger" onClick={() => act(q.id, 'rejected', `Rejected: ${q.title}`)}>Reject</button>
                  </>
                ) : (
                  <Badge kind={q.state === 'approved' ? 'good' : q.state === 'held' ? 'warning' : 'critical'}>
                    {q.state === 'approved' ? '✓ Approved' : q.state === 'held' ? '⏸ On hold' : '✕ Rejected'}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

function Alerts({ filters }) {
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Active Alerts" icon="🔔" value={priorityAlerts.length} accent="var(--status-critical)" foot="high-impact" />
        <Kpi label="Risk Surge (7d)" icon="🎯" value="+312" accent="var(--status-warning)" foot="customers into High" />
        <Kpi label="Complaint Spike" icon="📣" value="+28%" accent="var(--status-serious)" foot="vs 30-day baseline" />
        <Kpi label="Win-back Recovered" icon="✅" value="$186K" accent="var(--status-good)" trend="on track" trendDir="up" />
      </div>
      <Card title="Priority Alerts" sub="High-impact revenue and churn signals requiring attention" className="mt">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {priorityAlerts.map((a, i) => (
            <Alert key={i} level={a.level} title={a.title} metric={a.metric} when={a.when}>{a.detail}</Alert>
          ))}
        </div>
      </Card>
      <div className="grid grid-2 mt">
        <Card title="High-Risk Customer Surge" sub="Weekly movement into High risk tier">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} width={44} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtInt(v)} />} />
              <Line type="monotone" dataKey="riskCustomers" name="High-risk customers" stroke="#d03b3b" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Quick Actions" sub="Jump to where the work happens">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn" style={{ justifyContent: 'flex-start', height: 44 }} onClick={() => filters.setActive('risk')}>🎯 View High-Risk Customer Queue →</button>
            <button className="btn" style={{ justifyContent: 'flex-start', height: 44 }} onClick={() => filters.setActive('driver')}>🔍 Investigate Complaint Spike →</button>
            <button className="btn" style={{ justifyContent: 'flex-start', height: 44 }} onClick={() => filters.setActive('driver')}>🔧 Repeat Repair Cluster (Silverado) →</button>
            <button className="btn" style={{ justifyContent: 'flex-start', height: 44 }} onClick={() => filters.setActive('nba')}>🚀 Review Recommended Actions →</button>
          </div>
        </Card>
      </div>
    </>
  )
}
