import { useMemo, useState } from 'react'

type Inputs = { amount: number; rate: number; years: number; startDate: string }
type Row = { month: number; date: string; emi: number; principal: number; interest: number; balance: number }

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })

function calculate({ amount, rate, years, startDate }: Inputs) {
  const months = Math.max(1, Math.round(years * 12))
  const monthlyRate = rate / 1200
  const emi = monthlyRate ? amount * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1) : amount / months
  let balance = amount
  const start = new Date(`${startDate}T00:00:00`)
  const rows: Row[] = Array.from({ length: months }, (_, index) => {
    const interest = monthlyRate ? balance * monthlyRate : 0
    const principal = index === months - 1 ? balance : emi - interest
    balance = Math.max(0, balance - principal)
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1)
    return { month: index + 1, date: date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }), emi, principal, interest, balance }
  })
  return { emi, months, interest: emi * months - amount, total: emi * months, rows }
}

function App() {
  const [inputs, setInputs] = useState<Inputs>({ amount: 3500000, rate: 8.5, years: 20, startDate: '2026-08-01' })
  const [active, setActive] = useState<'overview' | 'schedule'>('overview')
  const [toast, setToast] = useState('')
  const result = useMemo(() => calculate(inputs), [inputs])
  const update = (key: keyof Inputs, value: string) => setInputs(old => ({ ...old, [key]: key === 'startDate' ? value : Number(value) || 0 }))
  const downloadCsv = () => {
    const csv = ['Month,Date,EMI,Principal,Interest,Outstanding Balance', ...result.rows.map(r => [r.month, r.date, r.emi.toFixed(2), r.principal.toFixed(2), r.interest.toFixed(2), r.balance.toFixed(2)].join(','))].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a'); link.href = url; link.download = 'emiwise-amortization.csv'; link.click(); URL.revokeObjectURL(url)
    setToast('Schedule downloaded'); window.setTimeout(() => setToast(''), 2400)
  }
  const share = async () => {
    const text = `My EMI for ${money.format(inputs.amount)} at ${inputs.rate}% for ${inputs.years} years is ${money.format(result.emi)}/month.`
    try { await navigator.share({ title: 'EMIwise calculation', text }) } catch { await navigator.clipboard?.writeText(text); setToast('Summary copied to clipboard'); window.setTimeout(() => setToast(''), 2400) }
  }
  const maxBalance = Math.max(...result.rows.map(r => r.balance))
  return <main>
    <nav className="nav"><a className="brand" href="#top"><span>e</span>miwise</a><div className="navlinks"><a href="#calculator">Calculator</a><a href="#insights">Insights</a><button className="ghost small" onClick={share}>↗ Share</button></div></nav>
    <section className="hero" id="top"><p className="eyebrow">SMARTER LOAN DECISIONS</p><h1>Know your EMI.<br/><i>Own your future.</i></h1><p className="lede">A clear, beautiful way to understand your loan payments, interest, and path to being debt-free.</p><div className="hero-meta"><span>● Instant results</span><span>⌁ 100% private</span><span>✓ Made for India</span></div></section>
    <section className="workspace" id="calculator">
      <aside className="controls"><div className="panel-title"><div><p className="eyebrow">YOUR LOAN</p><h2>Set your numbers</h2></div><button className="reset" onClick={() => setInputs({ amount: 3500000, rate: 8.5, years: 20, startDate: '2026-08-01' })}>Reset</button></div>
        <Field label="Loan amount" value={inputs.amount} min={100000} max={20000000} step={50000} display={money.format(inputs.amount)} onChange={v => update('amount', v)} />
        <Field label="Interest rate" value={inputs.rate} min={1} max={20} step={0.1} suffix="% p.a." display={`${inputs.rate.toFixed(1)}%`} onChange={v => update('rate', v)} />
        <Field label="Loan tenure" value={inputs.years} min={1} max={40} step={1} suffix="years" display={`${inputs.years} years`} onChange={v => update('years', v)} />
        <label className="date-field"><span>Loan start date</span><input type="month" value={inputs.startDate.slice(0,7)} onChange={e => update('startDate', `${e.target.value}-01`)} /></label>
      </aside>
      <section className="results"><div className="tabs"><button className={active === 'overview' ? 'selected' : ''} onClick={() => setActive('overview')}>Overview</button><button className={active === 'schedule' ? 'selected' : ''} onClick={() => setActive('schedule')}>Payment schedule</button><button className="download" onClick={downloadCsv}>↓ Export CSV</button></div>
      {active === 'overview' ? <>
        <div className="spotlight"><div><p>Monthly EMI</p><strong>{money.format(result.emi)}</strong><small>for {result.months} monthly payments</small></div><div className="circle"><span>₹</span><b>{compact.format(result.emi)}</b><small>/ month</small></div></div>
        <div className="stats"><Stat label="Principal amount" value={money.format(inputs.amount)} accent="blue"/><Stat label="Total interest" value={money.format(result.interest)} accent="orange"/><Stat label="Total payment" value={money.format(result.total)} accent="ink"/></div>
        <div className="chart-card" id="insights"><div className="chart-head"><div><p className="eyebrow">PAYMENT JOURNEY</p><h3>Your balance over time</h3></div><p><b>{money.format(inputs.amount)}</b> → <b>₹0</b></p></div><div className="chart"><div className="ylabels"><span>{compact.format(inputs.amount)}</span><span>{compact.format(inputs.amount/2)}</span><span>₹0</span></div><svg viewBox="0 0 650 180" preserveAspectRatio="none" aria-label="Loan balance trend"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#365ef4" stopOpacity=".25"/><stop offset="1" stopColor="#365ef4" stopOpacity="0"/></linearGradient></defs><path className="grid" d="M0 1H650M0 90H650M0 179H650"/><path className="area" d={`M0 0 ${result.rows.map((r,i) => `L${i/(result.rows.length-1)*650} ${180-r.balance/maxBalance*170}`).join(' ')} L650 180 L0 180Z`}/><path className="line" d={`M0 0 ${result.rows.map((r,i) => `L${i/(result.rows.length-1)*650} ${180-r.balance/maxBalance*170}`).join(' ')}`}/></svg><div className="xlabels"><span>{result.rows[0]?.date}</span><span>{result.rows[Math.floor(result.rows.length/2)]?.date}</span><span>{result.rows.at(-1)?.date}</span></div></div></div>
        <div className="split-card"><div><p className="eyebrow">COST BREAKDOWN</p><h3>Where your money goes</h3><div className="bar"><span style={{ width: `${inputs.amount/result.total*100}%` }} /></div><div className="legend"><span><i className="principal"/> Principal <b>{Math.round(inputs.amount/result.total*100)}%</b></span><span><i className="interest"/> Interest <b>{Math.round(result.interest/result.total*100)}%</b></span></div></div><div className="tip"><span>✦</span><p><b>Quick insight</b>Interest makes up {Math.round(result.interest/result.total*100)}% of your total repayment. A small prepayment early on can make a real difference.</p></div></div>
      </> : <Schedule rows={result.rows} />}</section>
    </section>
    <footer><span>emiwise</span><p>Plan with clarity. Borrow with confidence.</p><small>Estimates only. Actual loan terms may vary.</small></footer>{toast && <div className="toast">✓ {toast}</div>}
  </main>
}

function Field({ label, value, min, max, step, display, suffix, onChange }: { label: string; value: number; min: number; max: number; step: number; display: string; suffix?: string; onChange: (v: string) => void }) { return <div className="field"><div><label>{label}</label><output>{display}</output></div><input type="range" value={value} min={min} max={max} step={step} onChange={e => onChange(e.target.value)} /><div className="range-label"><span>{label === 'Loan amount' ? money.format(min) : `${min}${suffix ? ' ' + suffix : '%'}`}</span><span>{label === 'Loan amount' ? money.format(max) : `${max}${suffix ? ' ' + suffix : '%'}`}</span></div></div> }
function Stat({ label, value, accent }: { label: string; value: string; accent: string }) { return <div className={`stat ${accent}`}><p>{label}</p><strong>{value}</strong></div> }
function Schedule({ rows }: { rows: Row[] }) { return <div className="schedule"><div className="schedule-note">Each payment includes principal + interest. Values are rounded for display.</div><div className="table-wrap"><table><thead><tr><th>Month</th><th>Payment date</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody>{rows.map(r => <tr key={r.month}><td>{r.month}</td><td>{r.date}</td><td>{money.format(r.emi)}</td><td className="principal-text">{money.format(r.principal)}</td><td className="interest-text">{money.format(r.interest)}</td><td>{money.format(r.balance)}</td></tr>)}</tbody></table></div></div> }
export default App
