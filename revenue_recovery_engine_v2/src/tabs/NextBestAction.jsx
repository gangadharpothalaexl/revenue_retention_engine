import React, { useState, useMemo } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, Legend as RLegend,
} from 'recharts'
import { Card, Kpi, Badge, SubTabs } from '../components/ui.jsx'
import { Funnel, Donut, VizTooltip, AXIS, GRID } from '../components/charts.jsx'
import {
  nbaQueue, offerLibrary, channelMix, offerMix, approvalFunnel, campaigns,
  SEGMENTS, segmentStats, segName, segColor,
} from '../data/index.js'
import { fmtMoney, fmtInt, fmtMoneyFull, fmtPct } from '../lib/format.js'

const SUB = [
  { key: 'queue', label: 'Recommendation Queue', count: nbaQueue.length },
  { key: 'builder', label: 'Campaign Builder' },
  { key: 'offers', label: 'Offer Library', count: offerLibrary.length },
  { key: 'tasks', label: 'Advisor Task Queue' },
]

export default function NextBestAction({ filters, toast }) {
  const [sub, setSub] = useState('queue')
  return (
    <>
      <SubTabs tabs={SUB} active={sub} onChange={setSub} />
      {sub === 'queue' && <Queue toast={toast} filters={filters} />}
      {sub === 'builder' && <Builder toast={toast} />}
      {sub === 'offers' && <Offers toast={toast} />}
      {sub === 'tasks' && <Tasks toast={toast} />}
    </>
  )
}

function Queue({ toast, filters }) {
  const [decisions, setDecisions] = useState({})
  const [page, setPage] = useState(0)
  const PER = 10
  const rows = useMemo(() => {
    let r = nbaQueue
    if (filters.segFilter !== 'all') r = r.filter((c) => c.seg === filters.segFilter)
    return r
  }, [filters.segFilter])
  const pageRows = rows.slice(page * PER, page * PER + PER)
  const pages = Math.ceil(rows.length / PER)
  const decide = (id, d, msg) => { setDecisions((prev) => ({ ...prev, [id]: d })); toast.show(msg) }
  const pending = rows.filter((r) => !decisions[r.id])
  const expectedPending = pending.reduce((s, r) => s + r.expected, 0)

  return (
    <>
      <div className="grid grid-4">
        <Kpi label="NBA Recommendations" icon="🚀" value={fmtInt(rows.length)} accent="var(--series-1)" foot="generated, awaiting decision" />
        <Kpi label="Pending Approvals" icon="⏳" value={pending.length} accent="var(--status-warning)" foot="manager decision needed" />
        <Kpi label="Expected Recovery" icon="💰" value={fmtMoney(expectedPending)} accent="var(--status-good)" foot="if all approved" />
        <Kpi label="Approved" icon="✅" value={Object.values(decisions).filter((d) => d === 'approve').length} accent="var(--series-6)" foot="ready to execute" />
      </div>

      <div className="grid grid-2-1 mt">
        <Card title="Recommendation Queue" sub="Best offer, channel & timing per customer — approve, hold, or reject">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Customer</th><th>Offer</th><th>Channel</th><th>Timing</th><th className="num">Expected</th><th></th></tr></thead>
              <tbody>
                {pageRows.map((r) => (
                  <tr key={r.id}>
                    <td><div className="cell-strong">{r.name}</div><div className="tiny muted"><span className="b-dot" style={{ background: segColor(r.seg), display: 'inline-block', width: 7, height: 7, borderRadius: 4, marginRight: 4 }} />{segName(r.seg)}</div></td>
                    <td className="tiny">{r.offer}</td>
                    <td><Badge kind="info">{r.channel}</Badge></td>
                    <td className="tiny">{r.timing === 'Within 48h' ? <span style={{ color: 'var(--status-critical)', fontWeight: 600 }}>{r.timing}</span> : r.timing}</td>
                    <td className="num mono cell-strong">{fmtMoney(r.expected)}</td>
                    <td className="right nowrap">
                      {decisions[r.id] ? <Badge kind={decisions[r.id] === 'approve' ? 'good' : decisions[r.id] === 'hold' ? 'warning' : 'critical'}>{decisions[r.id]}</Badge>
                        : <span className="row gap-sm" style={{ justifyContent: 'flex-end' }}>
                          <button className="btn sm success" onClick={() => decide(r.id, 'approve', `Approved action for ${r.name}`)}>✓</button>
                          <button className="btn sm" onClick={() => decide(r.id, 'hold', `${r.name} on hold`)}>⏸</button>
                          <button className="btn sm danger" onClick={() => decide(r.id, 'reject', `Rejected action for ${r.name}`)}>✕</button>
                        </span>}
                    </td>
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

        <div>
          <Card title="Approval Funnel" sub="Draft → approved → launched → completed">
            <Funnel data={approvalFunnel} fmt={(v) => v + ' campaigns'} colorRamp={['#86b6ef', '#3987e5', '#256abf', '#1baf7a']} />
          </Card>
          <Card title="Channel Mix" sub="Reachable customers by channel" className="mt">
            <Donut data={channelMix.filter((c) => c.name !== 'Unreachable')} centerTop="4" centerBottom="channels" height={170} innerRadius={46} outerRadius={68} fmt={(v) => fmtInt(v)} />
            <div className="legend" style={{ justifyContent: 'center' }}>
              {channelMix.filter((c) => c.name !== 'Unreachable').map((c) => <span key={c.name} className="legend-item"><span className="legend-swatch" style={{ background: c.color }} />{c.name}</span>)}
            </div>
          </Card>
        </div>
      </div>

      <Card title="Recommended Offer Mix" sub="Distribution of recommended offers across the base" className="mt">
        <ResponsiveContainer width="100%" height={90}>
          <BarChart data={[offerMix.reduce((a, o) => ({ ...a, [o.name]: o.value }), { name: 'Offers' })]} layout="vertical" margin={{ left: 0, right: 8, top: 8, bottom: 8 }} stackOffset="expand">
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip content={<VizTooltip fmt={(v) => fmtInt(v)} />} />
            {offerMix.map((o) => <Bar key={o.name} dataKey={o.name} stackId="a" fill={o.color} radius={2} />)}
          </BarChart>
        </ResponsiveContainer>
        <div className="legend">
          {offerMix.map((o) => <span key={o.name} className="legend-item"><span className="legend-swatch" style={{ background: o.color }} />{o.name} · {fmtInt(o.value)}</span>)}
        </div>
      </Card>
    </>
  )
}

function Builder({ toast }) {
  const [segKey, setSegKey] = useState('lapsed')
  const [offer, setOffer] = useState('Win-back: Free Health Check')
  const [channel, setChannel] = useState('SMS')
  const [onlyReachable, setOnlyReachable] = useState(true)
  const [excludeNoConsent, setExcludeNoConsent] = useState(true)
  const [schedule, setSchedule] = useState('2026-08-10')

  const seg = segmentStats.find((s) => s.key === segKey)
  let audience = seg.count
  if (onlyReachable) audience = Math.round(audience * 0.86)
  if (excludeNoConsent) audience = Math.round(audience * 0.94)
  const expectedRecovery = Math.round(seg.recoverable * (audience / seg.count))
  const cost = Math.round(expectedRecovery * 0.16 + audience * 4.2)
  const net = expectedRecovery - cost

  return (
    <div className="grid grid-1-2">
      <Card title="Campaign Builder" sub="Create a campaign from a segment / opportunity">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label>Target Segment</label>
            <select className="input" value={segKey} onChange={(e) => setSegKey(e.target.value)}>
              {SEGMENTS.map((s) => <option key={s.key} value={s.key}>{s.name} ({fmtInt(s.count)})</option>)}
            </select>
          </div>
          <div className="field">
            <label>Offer</label>
            <select className="input" value={offer} onChange={(e) => setOffer(e.target.value)}>
              {offerLibrary.map((o) => <option key={o.name}>{o.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Channel</label>
            <div className="row gap-sm">
              {['SMS', 'Email', 'WhatsApp', 'Phone'].map((ch) => (
                <button key={ch} className={'filter-chip' + (channel === ch ? ' active' : '')} onClick={() => setChannel(ch)}>{ch}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Schedule launch</label>
            <input className="input" type="date" value={schedule} onChange={(e) => setSchedule(e.target.value)} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label className="row gap-sm" style={{ fontSize: 12.5, cursor: 'pointer' }}><input type="checkbox" checked={onlyReachable} onChange={(e) => setOnlyReachable(e.target.checked)} /> Only reachable customers (valid channel)</label>
            <label className="row gap-sm" style={{ fontSize: 12.5, cursor: 'pointer' }}><input type="checkbox" checked={excludeNoConsent} onChange={(e) => setExcludeNoConsent(e.target.checked)} /> Exclude customers without consent (eligibility rule)</label>
          </div>
        </div>
      </Card>

      <div>
        <div className="grid grid-3">
          <Kpi label="Audience" icon="👥" value={fmtInt(audience)} accent="var(--series-1)" foot={`of ${fmtInt(seg.count)} in segment`} />
          <Kpi label="Expected Recovery" icon="💰" value={fmtMoney(expectedRecovery)} accent="var(--status-good)" foot={`at ${fmtPct(seg.recoveryProb, 0)} recovery`} />
          <Kpi label="Net Value" icon="📈" value={fmtMoney(net)} accent="var(--series-6)" foot={`after ${fmtMoney(cost)} cost`} />
        </div>

        <Card title="Campaign Preview" sub="Eligibility applied · review before approval" className="mt">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              ['Segment', seg.name],
              ['Offer', offer],
              ['Channel', channel],
              ['Launch date', schedule],
              ['Audience after eligibility', fmtInt(audience) + ' customers'],
              ['Expected recovery', fmtMoneyFull(expectedRecovery)],
              ['Estimated cost', fmtMoneyFull(cost)],
            ].map(([k, v], i) => (
              <div key={i} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--grid)' }}>
                <span className="muted">{k}</span><b className="right">{v}</b>
              </div>
            ))}
          </div>

          <div className="alert warning mt">
            <span className="a-ico">🛡️</span>
            <div className="a-body"><b>Eligibility & suppression applied</b><span>Customers without consent, invalid contact, or an active suppression flag are automatically excluded to prevent wrong outreach and over-discounting.</span></div>
          </div>

          <div className="row gap-sm mt">
            <button className="btn" onClick={() => toast.show('Test message sent to campaign manager for preview')}>✉️ Send Test</button>
            <button className="btn" onClick={() => toast.show('Campaign draft saved')}>💾 Save Draft</button>
            <button className="btn primary flex1" onClick={() => toast.show(`Campaign submitted for approval — ${fmtInt(audience)} customers, ${fmtMoney(expectedRecovery)} expected`)}>🚀 Submit for Approval</button>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Offers({ toast }) {
  const [lib, setLib] = useState(offerLibrary)
  const toggle = (name) => setLib((prev) => prev.map((o) => (o.name === name ? { ...o, active: !o.active } : o)))
  return (
    <>
      <div className="grid grid-3">
        <Kpi label="Offers in Library" icon="🎁" value={lib.length} accent="var(--series-1)" foot="reusable offers & rules" />
        <Kpi label="Active Offers" icon="✅" value={lib.filter((o) => o.active).length} accent="var(--status-good)" foot="available to campaigns" />
        <Kpi label="Offer Types" icon="🏷️" value={new Set(lib.map((o) => o.type)).size} accent="var(--series-7)" foot="package, win-back, goodwill…" />
      </div>
      <Card title="Offer Library" sub="Reusable offers with eligibility rules — toggle availability" className="mt"
        tools={<button className="btn sm primary" onClick={() => toast.show('New offer template created')}>+ New Offer</button>}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Offer</th><th>Type</th><th>Cost</th><th>Best Use</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {lib.map((o) => (
                <tr key={o.name}>
                  <td className="cell-strong">{o.name}</td>
                  <td><Badge kind="neutral">{o.type}</Badge></td>
                  <td className="mono tiny">{o.cost}</td>
                  <td className="cell-muted tiny">{o.use}</td>
                  <td>{o.active ? <Badge kind="good">Active</Badge> : <Badge kind="neutral">Inactive</Badge>}</td>
                  <td className="right"><button className="btn sm" onClick={() => toggle(o.name)}>{o.active ? 'Disable' : 'Enable'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function Tasks({ toast }) {
  const initial = nbaQueue.filter((r) => r.channel === 'Phone' || r.tier === 'High').slice(0, 8).map((r, i) => ({
    ...r, due: ['Today', 'Today', 'Tomorrow', 'Tomorrow', 'Aug 8', 'Aug 8', 'Aug 9', 'Aug 9'][i], status: 'Open',
  }))
  const [tasks, setTasks] = useState(initial)
  const complete = (id) => { setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'Done' } : t))); toast.show('Task marked complete — outcome captured') }
  return (
    <>
      <div className="grid grid-4">
        <Kpi label="Advisor Tasks" icon="📞" value={tasks.length} accent="var(--series-1)" foot="high-touch follow-ups" />
        <Kpi label="Due Today" icon="🔥" value={tasks.filter((t) => t.due === 'Today' && t.status === 'Open').length} accent="var(--status-critical)" foot="callbacks & recovery" />
        <Kpi label="Completed" icon="✅" value={tasks.filter((t) => t.status === 'Done').length} accent="var(--status-good)" foot="this session" />
        <Kpi label="Expected Recovery" icon="💰" value={fmtMoney(tasks.reduce((s, t) => s + t.expected, 0))} accent="var(--series-6)" foot="across advisor tasks" />
      </div>
      <Card title="Advisor Task Queue" sub="Service manager callbacks and advisor follow-ups with customer context" className="mt">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Customer</th><th>Context / Offer</th><th>Channel</th><th>Due</th><th className="num">Expected</th><th></th></tr></thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} style={t.status === 'Done' ? { opacity: 0.55 } : undefined}>
                  <td><div className="cell-strong">{t.name}</div><div className="tiny muted">{segName(t.seg)}</div></td>
                  <td className="tiny">{t.offer}</td>
                  <td><Badge kind="info">{t.channel}</Badge></td>
                  <td className="tiny">{t.due === 'Today' ? <b style={{ color: 'var(--status-critical)' }}>Today</b> : t.due}</td>
                  <td className="num mono">{fmtMoney(t.expected)}</td>
                  <td className="right">{t.status === 'Done' ? <Badge kind="good">✓ Done</Badge> : <button className="btn sm primary" onClick={() => complete(t.id)}>Complete</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
