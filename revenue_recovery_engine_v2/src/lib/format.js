export const fmtInt = (n) => Math.round(n).toLocaleString('en-US')

export function fmtMoney(n, opts = {}) {
  const { decimals } = opts
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return '$' + (n / 1_000_000).toFixed(decimals ?? 1) + 'M'
  if (abs >= 1_000) return '$' + (n / 1_000).toFixed(decimals ?? 0) + 'K'
  return '$' + Math.round(n).toLocaleString('en-US')
}

export const fmtMoneyFull = (n) =>
  n < 0 ? '-$' + Math.round(-n).toLocaleString('en-US') : '$' + Math.round(n).toLocaleString('en-US')

export const fmtPct = (n, d = 0) => (n * 100).toFixed(d) + '%'
export const fmtPctRaw = (n, d = 0) => n.toFixed(d) + '%'

export const clsx = (...a) => a.filter(Boolean).join(' ')
