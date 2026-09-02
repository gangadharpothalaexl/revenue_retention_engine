import React from 'react'

export const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948']
export const AXIS = { stroke: '#c3c2b7', tick: { fill: '#898781', fontSize: 11 }, tickLine: false, axisLine: { stroke: '#e1e0d9' } }
export const GRID = { stroke: '#e1e0d9', strokeDasharray: '3 3', vertical: false }

// ---------- Custom themed tooltip ----------
export function VizTooltip({ active, payload, label, fmt, title }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div className="viz-tooltip">
      {(title || label != null) && <div className="tt-title">{title || label}</div>}
      {payload.map((p, i) => (
        <div className="tt-row" key={i}>
          <span className="tt-key">
            <span className="tt-swatch" style={{ background: p.color || p.fill || p.payload?.color }} />
            {p.name}
          </span>
          <span className="tt-val">{fmt ? fmt(p.value, p) : p.value?.toLocaleString?.() ?? p.value}</span>
        </div>
      ))}
    </div>
  )
}

// ---------- Donut with center label ----------
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
export function Donut({ data, centerTop, centerBottom, height = 200, innerRadius = 58, outerRadius = 82, fmt }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <div style={{ position: 'relative', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%"
            innerRadius={innerRadius} outerRadius={outerRadius} paddingAngle={2} stroke="var(--surface-1)" strokeWidth={2}>
            {data.map((d, i) => <Cell key={i} fill={d.color || SERIES[i % SERIES.length]} />)}
          </Pie>
          <Tooltip content={<VizTooltip fmt={fmt || ((v) => v.toLocaleString() + ' (' + Math.round((v / total) * 100) + '%)')} />} />
        </PieChart>
      </ResponsiveContainer>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{centerTop}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{centerBottom}</div>
        </div>
      </div>
    </div>
  )
}

// ---------- Horizontal funnel (custom) ----------
export function Funnel({ data, fmt, colorRamp }) {
  const max = Math.max(...data.map((d) => d.value))
  const ramp = colorRamp || ['#86b6ef', '#5598e7', '#3987e5', '#256abf', '#184f95']
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {data.map((d, i) => {
        const pct = (d.value / max) * 100
        const conv = i === 0 ? 100 : (d.value / data[0].value) * 100
        return (
          <div key={i}>
            <div className="row between" style={{ marginBottom: 3 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>{d.stage}</span>
              <span style={{ fontSize: 12.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {fmt ? fmt(d.value) : d.value.toLocaleString()}
                <span className="muted" style={{ fontWeight: 500, marginLeft: 6 }}>{conv.toFixed(0)}%</span>
              </span>
            </div>
            <div style={{ height: 30, borderRadius: 6, background: 'var(--surface-sunken)', overflow: 'hidden', position: 'relative' }}>
              <div style={{
                width: Math.max(pct, 2) + '%', height: '100%',
                background: ramp[i % ramp.length], borderRadius: 6,
                display: 'flex', alignItems: 'center', paddingLeft: 10,
                transition: 'width 0.5s cubic-bezier(0.16,1,0.3,1)',
              }} />
              {d.note && (
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                  {d.note}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---------- Heatmap ----------
export function HeatGrid({ rows, cols, data, accessor, fmt, min, max, hue = '42,120,214' }) {
  const values = data.map(accessor)
  const lo = min ?? Math.min(...values)
  const hi = max ?? Math.max(...values)
  const cell = (r, c) => data.find((d) => d.model === r && d.issue === c)
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `120px repeat(${cols.length}, 1fr)`, gap: 3, minWidth: 460 }}>
        <div />
        {cols.map((c) => <div key={c} className="heat-axis" style={{ justifyContent: 'center', fontSize: 10.5 }}>{c}</div>)}
        {rows.map((r) => (
          <React.Fragment key={r}>
            <div className="heat-axis" style={{ fontSize: 11 }}>{r}</div>
            {cols.map((c) => {
              const d = cell(r, c)
              const v = d ? accessor(d) : 0
              const t = (v - lo) / (hi - lo || 1)
              const alpha = 0.12 + t * 0.85
              const dark = t > 0.55
              return (
                <div key={c} className="heat-cell"
                  style={{ background: `rgba(${hue},${alpha.toFixed(2)})`, color: dark ? '#fff' : 'var(--text-secondary)' }}
                  title={`${r} · ${c}: ${fmt ? fmt(v) : v}`}>
                  {fmt ? fmt(v) : v}
                </div>
              )
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
