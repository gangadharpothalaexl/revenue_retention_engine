import React, { useState } from 'react'
import { SEGMENTS, dealerOptions, dateRangeOptions } from './data/index.js'
import AskAI from './components/AskAI.jsx'
import { useToast } from './components/ui.jsx'

import ExecutiveCommandCenter from './tabs/ExecutiveCommandCenter.jsx'
import Customer360 from './tabs/Customer360.jsx'
import RevenueLeakage from './tabs/RevenueLeakage.jsx'
import RiskPrediction from './tabs/RiskPrediction.jsx'
import DriverAnalysis from './tabs/DriverAnalysis.jsx'
import NextBestAction from './tabs/NextBestAction.jsx'
import Monitoring from './tabs/Monitoring.jsx'

const TABS = [
  { key: 'exec', num: '01', name: 'Executive Command Center', short: 'Executive', icon: '📊', Comp: ExecutiveCommandCenter },
  { key: 'c360', num: '02', name: 'Customer 360 & Coverage', short: 'Customer 360', icon: '👥', Comp: Customer360 },
  { key: 'leak', num: '03', name: 'Revenue Leakage & Opportunity', short: 'Leakage', icon: '💧', Comp: RevenueLeakage },
  { key: 'risk', num: '04', name: 'Risk Prediction & Churn', short: 'Risk', icon: '🎯', Comp: RiskPrediction },
  { key: 'driver', num: '05', name: 'Driver Analysis & Root Cause', short: 'Drivers', icon: '🔍', Comp: DriverAnalysis },
  { key: 'nba', num: '06', name: 'Next Best Action & Execution', short: 'Next Best Action', icon: '🚀', Comp: NextBestAction },
  { key: 'monitor', num: '07', name: 'Monitoring, Feedback & Learning', short: 'Monitoring', icon: '🔄', Comp: Monitoring },
]

const RISK_FILTERS = [
  { key: 'all', label: 'All Risk' },
  { key: 'High', label: 'High', dot: '#d03b3b' },
  { key: 'Medium', label: 'Medium', dot: '#fab219' },
  { key: 'Low', label: 'Low', dot: '#0ca30c' },
]

export default function App() {
  const [active, setActive] = useState('exec')
  const [dealer, setDealer] = useState('ABC Chevrolet')
  const [dateRange, setDateRange] = useState('YTD')
  const [segFilter, setSegFilter] = useState('all')
  const [riskFilter, setRiskFilter] = useState('all')
  const [askOpen, setAskOpen] = useState(false)
  const toast = useToast()

  const tab = TABS.find((t) => t.key === active)
  const Comp = tab.Comp
  const filters = { dealer, dateRange, segFilter, riskFilter, setActive }

  const exportSummary = () => toast.show('Exported manager-ready summary (PDF) — check downloads')

  return (
    <div className="app">
      {/* ---------------- Sidebar ---------------- */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">R</div>
          <div className="sidebar-brand-text">
            <b>Revenue Recovery</b>
            <span>Engine · v2.0</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section-label">Closed-Loop Flow</div>
          {TABS.map((t) => (
            <button key={t.key} className={'nav-item' + (active === t.key ? ' active' : '')} onClick={() => setActive(t.key)}>
              <span className="nav-ico">{t.icon}</span>
              <span>{t.short}</span>
              <span className="nav-num">{t.num}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="pulse-dot" />
          <span>Model healthy · AUC 0.87</span>
        </div>
      </aside>

      {/* ---------------- Main ---------------- */}
      <div className="main">
        {/* Top bar */}
        <header className="topbar">
          <div className="topbar-title">
            <b>{tab.name}</b>
            <span>AI-Powered Revenue Recovery Engine · Service-Lane Analytics</span>
          </div>
          <div className="topbar-spacer" />

          <div className="control">
            <span className="ctrl-ico">🏢</span>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
              <span className="ctrl-label">Dealer</span>
              <select value={dealer} onChange={(e) => setDealer(e.target.value)}>
                {dealerOptions.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="control">
            <span className="ctrl-ico">📅</span>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
              <span className="ctrl-label">Period</span>
              <select value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
                {dateRangeOptions.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <button className="btn" onClick={exportSummary}>⬇ Export</button>
          <button className="btn primary" onClick={() => setAskOpen(true)}>✨ Ask AI</button>
        </header>

        {/* Filter bar */}
        <div className="filterbar">
          <span className="filter-label">Segment</span>
          <button className={'filter-chip' + (segFilter === 'all' ? ' active' : '')} onClick={() => setSegFilter('all')}>All Segments</button>
          {SEGMENTS.map((s) => (
            <button key={s.key} className={'filter-chip' + (segFilter === s.key ? ' active' : '')} onClick={() => setSegFilter(segFilter === s.key ? 'all' : s.key)}>
              <span className="dot" style={{ background: s.hex }} />
              {s.short}
            </button>
          ))}
          <span style={{ width: 1, height: 22, background: 'var(--border)', margin: '0 6px' }} />
          <span className="filter-label">Risk</span>
          {RISK_FILTERS.map((r) => (
            <button key={r.key} className={'filter-chip' + (riskFilter === r.key ? ' active' : '')} onClick={() => setRiskFilter(r.key)}>
              {r.dot && <span className="dot" style={{ background: r.dot }} />}
              {r.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <main className="content" key={active}>
          <div className="fade-in">
            <Comp filters={filters} toast={toast} />
          </div>
        </main>
      </div>

      <AskAI open={askOpen} onClose={() => setAskOpen(false)} />
      {toast.node}
    </div>
  )
}
