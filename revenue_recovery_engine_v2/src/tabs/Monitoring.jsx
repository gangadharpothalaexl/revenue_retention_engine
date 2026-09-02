import React, { useState } from 'react'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  LineChart, Line, Legend as RLegend, ComposedChart, ReferenceLine,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs, Alert } from '../components/ui.jsx'
import { VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  KPI, monthlyTrend, campaigns, campaignTotals, controlVsTreatment, modelMetrics,
  segmentStats, segName,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtMoneyFull, fmtPct } from '../lib/format.js'

const SUB = [
  { key: 'overview', label: 'Performance Overview' },
  { key: 'campaign', label: 'Campaign Performance' },
  { key: 'model', label: 'Model Monitoring' },
  { key: 'learning', label: 'Learning Loop' },
]

export default function Monitoring({ filters, toast }) {
  const [sub, setSub] = useState('overview')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'overview' && <Overview />}
      {sub === 'campaign' && <Campaign />}
      {sub === 'model' && <Model toast={toast} />}
      {sub === 'learning' && <Learning filters={filters} toast={toast} />}
    </>
  )
}

function Overview() {
  const roiByCampaign = campaigns.map((c) => ({ name: c.id, roi: +(c.recovered / c.cost).toFixed(1), recovered: c.recovered }))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Revenue Recovered" icon="✅" value={fmtMoney(KPI.recoveredRevenue)} accent="var(--status-good)" trend="18.4%" trendDir="up" foot="completed service revenue" />
        <Kpi label="Net Revenue Recovery" icon="📈" value={fmtMoney(KPI.netRecovery)} accent="var(--series-6)" foot={`after ${fmtMoney(KPI.offerCost)} cost`} />
        <Kpi label="Campaign ROI" icon="🎯" value={KPI.campaignRoi} unit="x" accent="var(--series-1)" trend="+0.6x" trendDir="up" foot="net recovery ÷ cost" />
        <Kpi label="Retention Lift" icon="🔒" value={`+${(KPI.retentionLift * 100).toFixed(1)}`} unit="%" accent="var(--series-3)" trend="vs control" trendDir="up" foot="causal improvement" />
      </div>
      <div className="grid grid-4 mt">
        <Kpi label="Appointments Booked" icon="📅" value={fmtInt(campaignTotals.booked)} accent="var(--series-2)" foot="after outreach" />
        <Kpi label="Service Completed" icon="🔧" value={fmtInt(campaignTotals.completed)} accent="var(--series-7)" foot={`${fmtPct(campaignTotals.completed / campaignTotals.booked, 0)} of booked`} />
        <Kpi label="Churn Reduction" icon="📉" value={`−${(KPI.churnReduction * 100).toFixed(1)}`} unit="pp" accent="var(--status-good)" trend="outcome" trendDir="up" foot="vs baseline" />
        <Kpi label="Conversion Rate" icon="⚡" value={fmtPct(campaignTotals.booked / campaignTotals.reached, 1)} accent="var(--status-warning)" foot="reached → booked" />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Recovery Performance Trend" sub="Recovered revenue over the last 12 months">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
              <defs><linearGradient id="recG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1baf7a" stopOpacity={0.35} /><stop offset="100%" stopColor="#1baf7a" stopOpacity={0.02} /></linearGradient></defs>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={48} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtMoneyFull(v)} />} />
              <Area type="monotone" dataKey="recovered" name="Recovered" stroke="#1baf7a" strokeWidth={2.5} fill="url(#recG2)" dot={false} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card title="ROI by Campaign" sub="Financial efficiency">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={roiByCampaign} layout="vertical" margin={{ left: 12, right: 16, top: 8 }}>
              <CartesianGrid {...GRID} horizontal={false} />
              <XAxis type="number" {...AXIS} tickFormatter={(v) => v + 'x'} />
              <YAxis type="category" dataKey="name" {...AXIS} width={64} />
              <Tooltip content={<VizTooltip fmt={(v) => v + 'x'} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
              <Bar dataKey="roi" name="ROI" radius={[0, 4, 4, 0]}>
                {roiByCampaign.map((d, i) => <Cell key={i} fill={d.roi >= 6 ? '#0ca30c' : d.roi >= 4 ? '#2a78d6' : '#eda100'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </>
  )
}

function Campaign() {
  const funnelData = [
    { stage: 'Targeted', value: campaignTotals.targeted },
    { stage: 'Reached', value: campaignTotals.reached },
    { stage: 'Booked', value: campaignTotals.booked },
    { stage: 'Completed', value: campaignTotals.completed },
  ]
  const maxF = funnelData[0].value
  const expVsActual = campaigns.map((c) => ({ name: c.id, Expected: Math.round(c.recovered * 1.15), Actual: c.recovered }))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Targeted" icon="🎯" value={fmtInt(campaignTotals.targeted)} accent="var(--series-1)" foot="customers in campaigns" />
        <Kpi label="Reached" icon="📨" value={fmtInt(campaignTotals.reached)} accent="var(--series-3)" foot={fmtPct(campaignTotals.reached / campaignTotals.targeted, 0) + ' delivery'} />
        <Kpi label="Booked" icon="📅" value={fmtInt(campaignTotals.booked)} accent="var(--series-4)" foot="appointments" />
        <Kpi label="Recovered" icon="💰" value={fmtMoney(campaignTotals.recovered)} accent="var(--status-good)" foot={`ROI ${(campaignTotals.recovered / campaignTotals.cost).toFixed(1)}x`} />
      </div>

      <div className="grid grid-1-2 mt">
        <Card title="Campaign Funnel" sub="Targeted → reached → booked → completed">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6 }}>
            {funnelData.map((f, i) => (
              <div key={f.stage}>
                <div className="row between" style={{ marginBottom: 3 }}><span style={{ fontSize: 12.5, fontWeight: 600 }}>{f.stage}</span><b className="mono tiny">{fmtInt(f.value)} <span className="muted">({Math.round((f.value / maxF) * 100)}%)</span></b></div>
                <div style={{ height: 26, borderRadius: 6, background: 'var(--surface-sunken)', overflow: 'hidden' }}>
                  <div style={{ width: (f.value / maxF) * 100 + '%', height: '100%', background: ['#86b6ef', '#3987e5', '#256abf', '#1baf7a'][i], borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Expected vs Actual Recovery" sub="How realized recovery compares to forecast, per campaign">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={expVsActual} margin={{ left: 6, right: 8, top: 8 }} barGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="name" {...AXIS} fontSize={10} />
              <YAxis {...AXIS} tickFormatter={(v) => fmtMoney(v)} width={48} />
              <Tooltip content={<VizTooltip fmt={(v) => fmtMoneyFull(v)} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
              <RLegend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Expected" fill="#c3c2b7" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Actual" fill="#1baf7a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Campaign Performance Detail" sub="Reached, engaged, booked, completed & recovered revenue by campaign" className="mt">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Campaign</th><th>Segment</th><th className="num">Targeted</th><th className="num">Reached</th><th className="num">Booked</th><th className="num">Completed</th><th className="num">Recovered</th><th className="num">ROI</th><th>Status</th></tr></thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td><div className="cell-strong">{c.name}</div><div className="tiny muted mono">{c.id}</div></td>
                  <td className="tiny">{segName(c.segKey)}</td>
                  <td className="num mono">{fmtInt(c.targeted)}</td>
                  <td className="num mono">{fmtInt(c.reached)}</td>
                  <td className="num mono">{fmtInt(c.booked)}</td>
                  <td className="num mono">{fmtInt(c.completed)}</td>
                  <td className="num mono cell-strong">{fmtMoney(c.recovered)}</td>
                  <td className="num mono">{(c.recovered / c.cost).toFixed(1)}x</td>
                  <td><Badge kind={c.status === 'Active' ? 'good' : 'neutral'}>{c.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Control vs Treatment Lift" sub="Causal improvement where control groups exist" className="mt">
        <div className="grid grid-4">
          {controlVsTreatment.map((m) => {
            const lift = ((m.treatment - m.control) / m.control) * 100
            return (
              <div key={m.metric} className="card" style={{ boxShadow: 'none' }}><div style={{ padding: 14 }}>
                <div className="tiny muted" style={{ fontWeight: 700 }}>{m.metric}</div>
                <div className="row" style={{ gap: 14, marginTop: 10, alignItems: 'flex-end' }}>
                  <div><div className="tiny muted">Control</div><div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-muted)' }}>{m.control}</div></div>
                  <div><div className="tiny muted">Treatment</div><div style={{ fontSize: 18, fontWeight: 800, color: 'var(--status-good-text)' }}>{m.treatment}</div></div>
                </div>
                <div className="badge good" style={{ marginTop: 8 }}>▲ +{lift.toFixed(1)}% lift</div>
              </div></div>
            )
          })}
        </div>
      </Card>
    </>
  )
}

function Model({ toast }) {
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Model AUC" icon="📐" value={modelMetrics.auc} accent="var(--series-1)" trend="stable" trendDir="flat" foot="discrimination" />
        <Kpi label="Prediction Coverage" icon="🧮" value={fmtPct(modelMetrics.coverage, 1)} accent="var(--series-3)" foot="customers scored" />
        <Kpi label="Model Drift" icon="🌊" value={modelMetrics.driftStatus} accent="var(--status-good)" foot="within tolerance" />
        <Kpi label="Next Retrain" icon="🔁" value="Aug 15" accent="var(--series-7)" foot="scheduled" />
      </div>

      <div className="grid grid-2 mt">
        <Card title="Model Drift Monitor" sub="Population stability index — alert threshold at 0.10">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={monthlyTrend} margin={{ left: 6, right: 8, top: 8 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} width={44} domain={[0, 0.12]} />
              <Tooltip content={<VizTooltip fmt={(v) => v.toFixed(3)} />} />
              <ReferenceLine y={0.1} stroke="#d03b3b" strokeDasharray="4 4" label={{ value: 'Alert 0.10', fontSize: 10, fill: '#d03b3b', position: 'right' }} />
              <Area type="monotone" dataKey="drift" name="Drift (PSI)" stroke="#4a3aa7" fill="#4a3aa7" fillOpacity={0.12} strokeWidth={2.5} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Model Health Scorecard" sub="Governance metrics">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              ['AUC (discrimination)', modelMetrics.auc, 'good'],
              ['Precision', fmtPct(modelMetrics.precision, 0), 'good'],
              ['Recall', fmtPct(modelMetrics.recall, 0), 'warning'],
              ['Prediction coverage', fmtPct(modelMetrics.coverage, 1), 'good'],
              ['Avg confidence', fmtPct(modelMetrics.confidence, 0), 'good'],
              ['Last trained', modelMetrics.lastTrained, 'neutral'],
              ['Drift status', modelMetrics.driftStatus, 'good'],
            ].map(([k, v, kind], i) => (
              <div key={i} className="row between" style={{ padding: '9px 0', borderBottom: '1px solid var(--grid)' }}>
                <span className="muted">{k}</span>
                <span className="row gap-sm"><b className="mono">{v}</b>{kind !== 'neutral' && <span className="b-dot" style={{ width: 8, height: 8, borderRadius: 4, background: kind === 'good' ? 'var(--status-good)' : 'var(--status-warning)' }} />}</span>
              </div>
            ))}
          </div>
          <button className="btn primary mt" style={{ width: '100%' }} onClick={() => toast.show('Model retraining workflow started — enough new outcomes captured')}>🔁 Trigger Model Retraining</button>
        </Card>
      </div>

      <Alert level="good" title="Model governance healthy" metric="AUC 0.87" when="checked today">
        No significant drift detected. {fmtPct(modelMetrics.coverage, 1)} of customers have a valid score. Next scheduled retrain {modelMetrics.nextRetrain}.
      </Alert>
    </>
  )
}

function Learning({ filters, toast }) {
  const loops = [
    { n: 1, name: 'Data Quality Loop', color: '#e34948', purpose: 'Ensures no customer is missed and avoids wrong outreach.', steps: ['Invalid / unclassified customer', 'Correct / clean / reclassify', 'Reprocess Customer 360', 'Validate again', 'Coverage = 100%'] },
    { n: 2, name: 'Re-Engagement Loop', color: '#eda100', purpose: 'Prevents losing customers after one failed attempt.', steps: ['Customer does not book', 'Retry strategy (offer/channel/timing)', 'Back to best treatment journey', 'Execute outreach again'] },
    { n: 3, name: 'Dealer Root Cause Loop', color: '#1baf7a', purpose: 'Fixes the reason customers leave, not just the campaign response.', steps: ['Dealer process issue detected', 'Create corrective action', 'Inspection / training / escalation', 'Monitor CSI, NPS, repeat repair', 'Improve service quality'] },
    { n: 4, name: 'Model Learning Loop', color: '#4a3aa7', purpose: 'Makes the engine continuously improve over time.', steps: ['Campaign outcome captured', 'Measure ROI, retention, recovery', 'Update risk model, NBA logic, rules', 'Improve future recommendations', 'Back to AI risk & opportunity engine'] },
  ]
  const segResponse = segmentStats.map((s) => ({ name: s.short, response: Math.round((s.riskMix.high * 30 + 20) + (s.key === 'firstpaid' ? 22 : 0)), color: s.hex }))
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Outcomes Captured" icon="🏷️" value={fmtInt(campaignTotals.completed + 340)} accent="var(--series-1)" foot="labeled for learning" />
        <Kpi label="Best Action Win Rate" icon="🏆" value="63" unit="%" accent="var(--status-good)" trend="+7pp" trendDir="up" foot="NBA vs baseline" />
        <Kpi label="Model Improvement" icon="📈" value="+4.2" unit="%" accent="var(--series-6)" foot="recall since last retrain" />
        <Kpi label="Feedback Loops Active" icon="🔄" value="4" unit=" / 4" accent="var(--series-7)" foot="all closed-loop" />
      </div>

      <Card title="Four Feedback Loops" sub="How the Revenue Recovery Engine continuously improves — the closed-loop system" className="mt">
        <div className="grid grid-2" style={{ gap: 14 }}>
          {loops.map((l) => (
            <div key={l.n} className="card" style={{ boxShadow: 'none', borderLeft: `4px solid ${l.color}` }}>
              <div style={{ padding: 14 }}>
                <div className="row gap-sm" style={{ marginBottom: 6 }}>
                  <span className="tag-ico" style={{ background: l.color + '22', color: l.color, fontWeight: 800 }}>{l.n}</span>
                  <b style={{ fontSize: 13.5 }}>{l.name}</b>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', margin: '8px 0' }}>
                  {l.steps.map((s, i) => (
                    <React.Fragment key={i}>
                      <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: l.color + '15', color: 'var(--text-secondary)', fontWeight: 500 }}>{s}</span>
                      {i < l.steps.length - 1 && <span style={{ color: l.color, fontSize: 11 }}>→</span>}
                    </React.Fragment>
                  ))}
                  <span style={{ color: l.color, fontSize: 13 }}>↻</span>
                </div>
                <div className="tiny muted"><b>Purpose:</b> {l.purpose}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-2-1 mt">
        <Card title="Segment Response Rate" sub="Which segments respond best — feeds NBA & offer strategy updates">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={segResponse} margin={{ left: 6, right: 8, top: 8 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="name" {...AXIS} interval={0} angle={-18} textAnchor="end" height={54} fontSize={10} />
              <YAxis {...AXIS} width={40} tickFormatter={(v) => v + '%'} />
              <Tooltip content={<VizTooltip fmt={(v) => v + '%'} />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
              <Bar dataKey="response" name="Response rate" radius={[4, 4, 0, 0]}>
                {segResponse.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Close the Loop" sub="Feed outcomes back into the model">
          <div className="alert good"><span className="a-ico">✅</span><div className="a-body"><b>Learning loop ready</b><span>{fmtInt(campaignTotals.completed + 340)} labeled outcomes available for the next retraining cycle.</span></div></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            <button className="btn" style={{ justifyContent: 'flex-start', height: 42 }} onClick={() => toast.show('Optimization recommendation generated')}>💡 Create Optimization Recommendation</button>
            <button className="btn" style={{ justifyContent: 'flex-start', height: 42 }} onClick={() => filters.setActive('exec')}>📊 Export Performance Report</button>
            <button className="btn primary" style={{ justifyContent: 'flex-start', height: 42 }} onClick={() => toast.show('Learning loop closed — outcomes marked available for model feedback')}>🔄 Close Learning Loop</button>
          </div>
        </Card>
      </div>
    </>
  )
}
