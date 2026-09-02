import React, { useState } from 'react'
import { clsx } from '../lib/format.js'

// ---------- Card ----------
export function Card({ title, sub, tools, children, className, bodyClass, style }) {
  return (
    <div className={clsx('card', className)} style={style}>
      {(title || tools) && (
        <div className="card-head">
          <div>
            {title && <h3>{title}</h3>}
            {sub && <div className="sub">{sub}</div>}
          </div>
          {tools && <div className="card-tools">{tools}</div>}
        </div>
      )}
      <div className={clsx('card-body', bodyClass)}>{children}</div>
    </div>
  )
}

// ---------- KPI card ----------
export function Kpi({ label, icon, value, unit, accent = 'var(--brand)', trend, trendDir = 'up', foot }) {
  return (
    <div className="kpi">
      <div className="kpi-accent" style={{ background: accent }} />
      <div className="kpi-label">
        {icon && <span className="kpi-ico">{icon}</span>}
        {label}
      </div>
      <div className="kpi-value">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      <div className="kpi-foot">
        {trend != null && (
          <span className={clsx('trend', trendDir)}>
            {trendDir === 'up' ? '▲' : trendDir === 'down' ? '▼' : '■'} {trend}
          </span>
        )}
        {foot && <span>{foot}</span>}
      </div>
    </div>
  )
}

// ---------- Badge ----------
export function Badge({ children, kind = 'neutral', dot }) {
  return (
    <span className={clsx('badge', kind)}>
      {dot && <span className="b-dot" style={{ background: dot }} />}
      {children}
    </span>
  )
}

export function tierKind(tier) {
  return tier === 'High' ? 'critical' : tier === 'Medium' ? 'warning' : 'good'
}

// ---------- Sub tabs ----------
export function SubTabs({ tabs, active, onChange }) {
  return (
    <div className="subtabs">
      {tabs.map((t) => {
        const key = typeof t === 'string' ? t : t.key
        const label = typeof t === 'string' ? t : t.label
        const count = typeof t === 'object' ? t.count : undefined
        return (
          <button key={key} className={clsx('subtab', active === key && 'active')} onClick={() => onChange(key)}>
            {label}
            {count != null && <span className="badge-count">{count}</span>}
          </button>
        )
      })}
    </div>
  )
}

// ---------- Meter ----------
export function Meter({ value, color = 'var(--brand)', height = 8 }) {
  return (
    <div className="meter" style={{ height }}>
      <span style={{ width: Math.min(100, Math.max(0, value)) + '%', background: color }} />
    </div>
  )
}

// ---------- Horizontal ranking row ----------
export function RankRow({ label, value, max, color, display, icon }) {
  const pct = max ? (value / max) * 100 : 0
  return (
    <div className="rank-row">
      <div className="rank-label">
        {icon && <span style={{ marginRight: 6 }}>{icon}</span>}
        {label}
      </div>
      <div className="rank-track">
        <div className="rank-fill" style={{ width: Math.max(pct, 3) + '%', background: color }}>
          {pct > 22 && (display ?? value)}
        </div>
      </div>
      <div className="rank-val">{display ?? value}</div>
    </div>
  )
}

// ---------- Legend ----------
export function Legend({ items }) {
  return (
    <div className="legend">
      {items.map((it) => (
        <span key={it.name} className="legend-item">
          <span className="legend-swatch" style={{ background: it.color }} />
          {it.name}
        </span>
      ))}
    </div>
  )
}

// ---------- Alert ----------
export function Alert({ level = 'warning', title, children, metric, when, icon }) {
  const ico = icon ?? { critical: '🚨', warning: '⚠️', serious: '🟠', good: '✅' }[level]
  return (
    <div className={clsx('alert', level)}>
      <span className="a-ico">{ico}</span>
      <div className="a-body flex1">
        <b>{title}</b>
        <span>{children}</span>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        {metric && <div style={{ fontWeight: 800, fontSize: 15 }}>{metric}</div>}
        {when && <div className="tiny muted">{when}</div>}
      </div>
    </div>
  )
}

// ---------- Drawer ----------
export function Drawer({ open, onClose, title, sub, children, footer }) {
  if (!open) return null
  return (
    <>
      <div className="drawer-scrim" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true">
        <div className="drawer-head">
          <div>
            <h3 style={{ fontSize: 16 }}>{title}</h3>
            {sub && <div className="sub" style={{ marginTop: 3 }}>{sub}</div>}
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', background: 'var(--surface-1)' }}>{footer}</div>}
      </div>
    </>
  )
}

// ---------- Modal ----------
export function Modal({ open, onClose, children, width }) {
  if (!open) return null
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal" style={width ? { width } : undefined} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

// ---------- Toast ----------
export function useToast() {
  const [toast, setToast] = useState(null)
  const show = (msg, kind = 'good') => {
    setToast({ msg, kind })
    setTimeout(() => setToast(null), 2600)
  }
  const node = toast ? (
    <div style={{
      position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 200,
      background: 'var(--text-primary)', color: '#fff', padding: '11px 18px', borderRadius: 10,
      boxShadow: 'var(--shadow-lg)', fontSize: 13, fontWeight: 600, display: 'flex', gap: 9, alignItems: 'center',
      animation: 'slideIn 0.2s',
    }}>
      <span>{toast.kind === 'good' ? '✅' : toast.kind === 'warn' ? '⚠️' : 'ℹ️'}</span>
      {toast.msg}
    </div>
  ) : null
  return { show, node }
}

// ---------- Empty / Info ----------
export function Info({ children }) {
  return <div className="tiny muted" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>ℹ️ {children}</div>
}
