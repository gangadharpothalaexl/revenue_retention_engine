import React, { useState } from 'react'
import { Modal } from './ui.jsx'
import { KPI, opportunities, riskCounts, drivers } from '../data/index.js'
import { fmtMoney, fmtInt } from '../lib/format.js'

const PRESETS = [
  'Show top revenue recovery opportunities for ABC Chevrolet',
  'Which segment has the most revenue at risk?',
  'How many high-risk customers need action now?',
  'What is the biggest root cause of leakage?',
  'What is our campaign ROI and recovered revenue?',
]

function answer(q) {
  const s = q.toLowerCase()
  if (s.includes('opportunit')) {
    const top = opportunities.slice(0, 3)
    return {
      text: `Top 3 recovery opportunities by net value for ABC Chevrolet:`,
      list: top.map((o) => `${o.name} — ${fmtInt(o.customers)} customers, ${fmtMoney(o.net)} net recoverable (${o.action}, ${o.urgency} urgency)`),
      foot: `Total recoverable across all segments: ${fmtMoney(KPI.recoverableRevenue)} of ${fmtMoney(KPI.revenueAtRisk)} at risk.`,
    }
  }
  if (s.includes('segment') && s.includes('risk')) {
    return {
      text: `Lapsed / Dormant carries the most revenue at risk: $980K across 3,500 customers.`,
      list: ['Lapsed / Dormant — $980K', 'Quality Issue / Complaint — $560K', 'First Paid Service Due — $520K'],
      foot: `These three segments account for 73% of the $2.8M total revenue at risk.`,
    }
  }
  if (s.includes('high-risk') || s.includes('high risk') || s.includes('now')) {
    return {
      text: `${fmtInt(riskCounts.High)} customers are currently in the High risk tier and are queued for action.`,
      list: [`Medium risk: ${fmtInt(riskCounts.Medium)}`, `Low risk: ${fmtInt(riskCounts.Low)}`],
      foot: `High-risk customers are prioritized in the Risk Prediction → Customer Risk Queue.`,
    }
  }
  if (s.includes('root cause') || s.includes('leakage') || s.includes('driver')) {
    return {
      text: `The biggest root cause of leakage is "${drivers[0].driver}".`,
      list: drivers.slice(0, 3).map((d) => `${d.driver} — ${fmtMoney(d.atRisk)} at risk (${fmtInt(d.customers)} customers)`),
      foot: `See Driver Analysis & Root Cause for the full Pareto and dealer corrective actions.`,
    }
  }
  if (s.includes('roi') || s.includes('recovered') || s.includes('revenue')) {
    return {
      text: `Recovered revenue to date is ${fmtMoney(KPI.recoveredRevenue)} at a campaign ROI of ${KPI.campaignRoi}x.`,
      list: [`Net recovery: ${fmtMoney(KPI.netRecovery)}`, `Offer/campaign cost: ${fmtMoney(KPI.offerCost)}`, `Retention lift: +${(KPI.retentionLift * 100).toFixed(1)}%`],
      foot: `Full breakdown in Monitoring, Feedback & Learning.`,
    }
  }
  return {
    text: `I can help you explore revenue at risk, recoverable opportunity, high-risk customers, root causes, and campaign ROI. Try one of the suggested questions.`,
    list: [], foot: '',
  }
}

export default function AskAI({ open, onClose }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')

  const ask = (q) => {
    if (!q.trim()) return
    const a = answer(q)
    setMessages((m) => [...m, { role: 'user', text: q }, { role: 'ai', ...a }])
    setInput('')
  }

  return (
    <Modal open={open} onClose={onClose} width={660}>
      <div style={{ padding: '16px 20px', background: 'linear-gradient(135deg,#0f1b2d,#14263f)', color: '#fff', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg,#2a78d6,#1baf7a)', display: 'grid', placeItems: 'center', fontSize: 18 }}>✨</div>
        <div>
          <b style={{ fontSize: 15 }}>Ask AI · Revenue Advisor</b>
          <div style={{ fontSize: 11.5, opacity: 0.7 }}>Plain-language questions about coverage, risk & recovery</div>
        </div>
        <button className="drawer-close" style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff' }} onClick={onClose}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 20, maxHeight: '46vh', background: 'var(--surface-3)' }}>
        {messages.length === 0 && (
          <div>
            <div className="muted tiny" style={{ marginBottom: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Suggested questions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {PRESETS.map((p) => (
                <button key={p} className="btn" style={{ justifyContent: 'flex-start', height: 'auto', padding: '10px 12px', textAlign: 'left', fontWeight: 500 }} onClick={() => ask(p)}>
                  💬 {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          m.role === 'user' ? (
            <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', margin: '10px 0' }}>
              <div style={{ background: 'var(--brand)', color: '#fff', padding: '9px 13px', borderRadius: '12px 12px 2px 12px', maxWidth: '80%', fontSize: 13 }}>{m.text}</div>
            </div>
          ) : (
            <div key={i} style={{ display: 'flex', gap: 10, margin: '10px 0' }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#2a78d6,#1baf7a)', display: 'grid', placeItems: 'center', fontSize: 14, flexShrink: 0 }}>✨</div>
              <div style={{ background: 'var(--surface-1)', border: '1px solid var(--border)', padding: '11px 14px', borderRadius: '12px 12px 12px 2px', maxWidth: '82%', fontSize: 13 }}>
                <div style={{ marginBottom: m.list?.length ? 8 : 0 }}>{m.text}</div>
                {m.list?.length > 0 && (
                  <ul style={{ margin: '0 0 6px', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {m.list.map((l, j) => <li key={j} style={{ fontSize: 12.5 }}>{l}</li>)}
                  </ul>
                )}
                {m.foot && <div className="tiny muted" style={{ marginTop: 4 }}>{m.foot}</div>}
              </div>
            </div>
          )
        ))}
      </div>

      <div style={{ padding: 14, borderTop: '1px solid var(--border)', background: 'var(--surface-1)', display: 'flex', gap: 8 }}>
        <input className="input" placeholder="Ask about revenue, risk, or recovery…" value={input}
          onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask(input)} />
        <button className="btn primary" onClick={() => ask(input)}>Ask</button>
      </div>
    </Modal>
  )
}
