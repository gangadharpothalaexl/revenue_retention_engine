import React, { useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  ScatterChart, Scatter, ZAxis, LineChart, Line,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs, RankRow, Info } from '../components/ui.jsx'
import { Funnel, VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  KPI, leakageFunnel, leakageCategories, opportunities, segmentStats,
  defaultAssumptions, monthlyTrend, TOTAL_AT_RISK, TOTAL_RECOVERABLE, segColor,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtMoneyFull, fmtPct } from '../lib/format.js'

const SUB = [
  { key: 'overview', label: 'Leakage Overview' },
  { key: 'priority', label: 'Opportunity Prioritization' },
  { key: 'categories', label: 'Leakage Categories' },
  { key: 'assumptions', label: 'Financial Assumptions' },
]

export default function RevenueLeakage({ filters, toast }) {
  const [sub, setSub] = useState('overview')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'overview' && <Overview />}
      {sub === 'priority' && <Priority toast={toast} />}
      {sub === 'categories' && <Categories />}
      {sub === 'assumptions' && <Assumptions toast={toast} />}
    </>
  )
}

function Overview() {
  const maxSeg = Math.max(...segmentStats.map((s) => s.atRisk))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Total Revenue at Risk" icon="⚠️" value={fmtMoney(TOTAL_AT_RISK)} accent="var(--status-critical)" foot="future service value exposed" />
        <Kpi label="Expected Recoverable" icon="💰" value={fmtMoney(TOTAL_RECOVERABLE)} accent="var(--status-good)" trend={`${Math.round(TOTAL_RECOVERABLE / TOTAL_AT_RISK * 100)}%`} trendDir="flat" foot="adjusted by recovery prob." />
        <Kpi label="Net Recovery Value" icon="📈" value={fmtMoney(TOTAL_RECOVERABLE - Math.round(TOTAL_RECOVERABLE * 0.16))} accent="var(--series-6)" foot="after offer & campaign cost" />
        <Kpi label="Recovery Probability" icon="🎲" value={fmtPct(TOTAL_RECOVERABLE / TOTAL_AT_RISK, 0)} accent="var(--series-1)" foot="blended across segments" />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Revenue Leakage Funnel" sub="Total opportunity → reachable → targeted → recoverable → recovered">
          <Funnel data={leakageFunnel} fmt={fmtMoney} />
        </Card>
        <Card title="Segment Ranking" sub="Revenue at risk contribution">
          <div style={{ paddingTop: 4 }}>
            {[...segmentStats].sort((a, b) => b.atRisk - a.atRisk).map((s) => (
              <RankRow key={s.key} label={s.short} value={s.atRisk} max={maxSeg} color={s.hex} display={fmtMoney(s.atRisk)} />
            ))}
          </div>
        </Card>
      </div>

      <Card title="Revenue Leakage Trend" sub="Total revenue at risk over time — declining as recovery actions land" className="mt">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="month" {...AXIS} />
            <YAxis {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={48} domain={['dataMin - 100000', 'dataMax + 50000']} />
            <Tooltip content={<VizTooltip fmt={(v) => fmtMoneyFull(v)} />} />
            <Line type="monotone" dataKey="atRisk" name="Revenue at Risk" stroke="#d03b3b" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </>
  )
}

function Priority({ toast }) {
  const bubble = opportunities.map((o) => ({
    x: Math.round(o.recoveryProb * 100),
    y: o.net,
    z: o.customers,
    name: o.name,
    fill: segColor(o.segKey),
    urgency: o.urgency,
  }))
  return (
    <>
      <div className="grid grid-2-1">
        <Card title="Opportunity Matrix" sub="Recovery probability × net value × customer count (bubble size)">
          <ResponsiveContainer width="100%" height={320}>
            <ScatterChart margin={{ left: 10, right: 20, top: 12, bottom: 20 }}>
              <CartesianGrid {...GRID} vertical />
              <XAxis type="number" dataKey="x" name="Recovery prob" unit="%" {...AXIS} domain={[0, 70]} label={{ value: 'Recovery probability →', position: 'insideBottom', offset: -8, fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis type="number" dataKey="y" name="Net value" {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={52} label={{ value: 'Net value ↑', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--text-muted)' }} />
              <ZAxis type="number" dataKey="z" range={[120, 1400]} />
              <Tooltip content={<BubbleTip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter data={bubble}>
                {bubble.map((b, i) => <Cell key={i} fill={b.fill} fillOpacity={0.72} stroke={b.fill} strokeWidth={1.5} />)}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <Info>Top-right, large bubbles = biggest, most-achievable opportunities.</Info>
        </Card>
        <Card title="Priority Backlog" sub="Ranked opportunities">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {opportunities.slice(0, 5).map((o, i) => (
              <div key={o.id} style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r-md)' }}>
                <div className="row between">
                  <b style={{ fontSize: 12.5 }}>#{i + 1} {o.name}</b>
                  <Badge kind={o.urgency === 'High' ? 'critical' : o.urgency === 'Medium' ? 'warning' : 'good'}>{o.urgency}</Badge>
                </div>
                <div className="tiny muted" style={{ marginTop: 4 }}>{fmtMoney(o.net)} net · {fmtInt(o.customers)} customers · {fmtPct(o.recoveryProb, 0)} prob</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Opportunity Backlog" sub="Full prioritized list — send to Next Best Action to create a campaign" className="mt">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>ID</th><th>Opportunity</th><th className="num">Customers</th><th className="num">At Risk</th><th className="num">Recoverable</th><th className="num">Offer Cost</th><th className="num">Net Value</th><th>Urgency</th><th></th></tr></thead>
            <tbody>
              {opportunities.map((o) => (
                <tr key={o.id}>
                  <td className="mono tiny">{o.id}</td>
                  <td className="cell-strong">{o.name}</td>
                  <td className="num mono">{fmtInt(o.customers)}</td>
                  <td className="num mono">{fmtMoney(o.atRisk)}</td>
                  <td className="num mono">{fmtMoney(o.recoverable)}</td>
                  <td className="num mono">{fmtMoney(o.offerCost)}</td>
                  <td className="num mono cell-strong">{fmtMoney(o.net)}</td>
                  <td><Badge kind={o.urgency === 'High' ? 'critical' : o.urgency === 'Medium' ? 'warning' : 'good'}>{o.urgency}</Badge></td>
                  <td className="right"><button className="btn sm" onClick={() => toast.show(`Draft campaign created for "${o.name}"`)}>+ Campaign</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function BubbleTip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="viz-tooltip">
      <div className="tt-title"><span className="tt-swatch" style={{ background: d.fill, display: 'inline-block', marginRight: 6 }} />{d.name}</div>
      <div className="tt-row"><span className="tt-key">Recovery prob.</span><span className="tt-val">{d.x}%</span></div>
      <div className="tt-row"><span className="tt-key">Net value</span><span className="tt-val">{fmtMoneyFull(d.y)}</span></div>
      <div className="tt-row"><span className="tt-key">Customers</span><span className="tt-val">{fmtInt(d.z)}</span></div>
      <div className="tt-row"><span className="tt-key">Urgency</span><span className="tt-val">{d.urgency}</span></div>
    </div>
  )
}

function Categories() {
  const maxCat = Math.max(...leakageCategories.map((c) => c.atRisk))
  const byAction = [
    { action: 'Win-back', net: 252000, color: '#eb6834' },
    { action: '3Y/5Y Package', net: 243600, color: '#1baf7a' },
    { action: 'Goodwill Recovery', net: 193200, color: '#e34948' },
    { action: 'Preventive Reminder', net: 126000, color: '#eda100' },
    { action: 'Loyalty', net: 42000, color: '#008300' },
    { action: 'Data Validation', net: 21000, color: '#4a3aa7' },
  ]
  return (
    <>
      <Card title="Revenue Loss by Reason" sub="Where revenue is leaking — by leakage category">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Leakage Category</th><th className="num">Customers</th><th>Revenue at Risk</th><th className="num">Recoverable</th><th className="num">Recovery %</th></tr></thead>
            <tbody>
              {leakageCategories.map((c) => (
                <tr key={c.cat}>
                  <td className="cell-strong">{c.cat}</td>
                  <td className="num mono">{fmtInt(c.customers)}</td>
                  <td style={{ minWidth: 220 }}>
                    <div className="row gap-sm">
                      <div className="cellbar flex1"><span style={{ width: (c.atRisk / maxCat) * 100 + '%', background: 'var(--status-critical)' }} /></div>
                      <span className="mono tiny nowrap">{fmtMoney(c.atRisk)}</span>
                    </div>
                  </td>
                  <td className="num mono">{fmtMoney(c.recoverable)}</td>
                  <td className="num mono">{fmtPct(c.recoverable / c.atRisk, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Net Recovery by Action Type" sub="Which intervention delivers the most net recovery" className="mt">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={byAction} layout="vertical" margin={{ left: 30, right: 20, top: 8 }}>
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" {...AXIS} tickFormatter={(v) => fmtMoney(v)} />
            <YAxis type="category" dataKey="action" {...AXIS} width={120} />
            <Tooltip content={<VizTooltip fmt={(v) => fmtMoneyFull(v)} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
            <Bar dataKey="net" name="Net recovery" radius={[0, 4, 4, 0]}>
              {byAction.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </>
  )
}

function Assumptions({ toast }) {
  const [a, setA] = useState(defaultAssumptions)
  const set = (k) => (e) => setA((prev) => ({ ...prev, [k]: parseFloat(e.target.value) }))

  // live recompute of a scenario recoverable estimate
  const baseCustomers = 12000 // addressable
  const grossOpportunity = Math.round(baseCustomers * a.avgRoValue * a.visitFrequency)
  const recoverable = Math.round(grossOpportunity * (a.recoveryProbability / 100))
  const offerCost = Math.round(recoverable * (a.offerCostPct / 100))
  const campaignCost = Math.round(baseCustomers * a.campaignCostPerCustomer)
  const net = recoverable - offerCost - campaignCost
  const roi = ((recoverable) / (offerCost + campaignCost)).toFixed(1)

  const sliders = [
    { k: 'avgRoValue', label: 'Average RO Value', min: 200, max: 700, step: 10, fmt: (v) => '$' + v, hint: 'Expected revenue per retained service customer' },
    { k: 'visitFrequency', label: 'Visit Frequency (per year)', min: 1, max: 3, step: 0.1, fmt: (v) => v.toFixed(1) + '×', hint: 'Expected service visits per year' },
    { k: 'recoveryProbability', label: 'Recovery Probability', min: 10, max: 70, step: 1, fmt: (v) => v + '%', hint: 'Likelihood of conversion / retention after action' },
    { k: 'offerCostPct', label: 'Offer Cost', min: 0, max: 40, step: 1, fmt: (v) => v + '%', hint: 'Discount / goodwill as % of recovered revenue' },
    { k: 'campaignCostPerCustomer', label: 'Campaign Cost / Customer', min: 1, max: 12, step: 0.1, fmt: (v) => '$' + v.toFixed(1), hint: 'Outreach cost per targeted customer' },
  ]

  return (
    <>
      <div className="grid grid-1-2">
        <Card title="Editable Assumptions" sub="Adjust inputs — the business case recomputes live"
          tools={<div className="row gap-sm">
            <button className="btn sm" onClick={() => setA(defaultAssumptions)}>Reset</button>
            <button className="btn sm primary" onClick={() => toast.show('Assumptions saved with version control (audit trail)')}>Save</button>
          </div>}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 6 }}>
            {sliders.map((s) => (
              <div className="field" key={s.k}>
                <div className="row between">
                  <label>{s.label}</label>
                  <b className="mono" style={{ color: 'var(--brand)' }}>{s.fmt(a[s.k])}</b>
                </div>
                <input type="range" min={s.min} max={s.max} step={s.step} value={a[s.k]} onChange={set(s.k)} />
                <span className="field-hint">{s.hint}</span>
              </div>
            ))}
          </div>
        </Card>

        <div>
          <div className="grid grid-2">
            <Kpi label="Gross Opportunity" icon="💵" value={fmtMoney(grossOpportunity)} accent="var(--status-critical)" foot={`${fmtInt(baseCustomers)} addressable customers`} />
            <Kpi label="Expected Recoverable" icon="💰" value={fmtMoney(recoverable)} accent="var(--status-good)" foot={`at ${a.recoveryProbability}% recovery`} />
            <Kpi label="Net Recovery" icon="📈" value={fmtMoney(net)} accent="var(--series-6)" foot={`after ${fmtMoney(offerCost + campaignCost)} cost`} />
            <Kpi label="Projected ROI" icon="🎯" value={roi} unit="x" accent="var(--series-1)" foot="recoverable ÷ total cost" />
          </div>
          <Card title="Scenario Cost Breakdown" className="mt">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {[
                ['Gross opportunity', fmtMoneyFull(grossOpportunity), false],
                ['Recovery probability', a.recoveryProbability + '%', false],
                ['Expected recoverable', fmtMoneyFull(recoverable), true],
                ['Offer cost', '-' + fmtMoneyFull(offerCost), false],
                ['Campaign cost', '-' + fmtMoneyFull(campaignCost), false],
                ['Net recovery value', fmtMoneyFull(net), true],
              ].map(([k, v, strong], i) => (
                <div key={i} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--grid)' }}>
                  <span className={strong ? 'cell-strong' : 'muted'}>{k}</span>
                  <span className={'mono ' + (strong ? 'cell-strong' : '')}>{v}</span>
                </div>
              ))}
            </div>
            <Info>Finance audit trail: every assumption change is versioned with an approval log.</Info>
          </Card>
        </div>
      </div>
    </>
  )
}
