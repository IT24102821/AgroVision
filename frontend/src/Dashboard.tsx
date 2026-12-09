import { Activity, ArrowRight, Layers3, Leaf, ScanLine } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { getCatalog } from './api'
import { useHistory } from './history'
import { Empty, Loading, OpenDetection, PredictionTable, count } from './ui'

const ActivityChart = lazy(() => import('./ActivityChart'))

function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth(), date.getDate()].join('-')
}

export function Dashboard() {
  const { items } = useHistory()
  const catalog = useQuery({ queryKey: ['classes'], queryFn: getCatalog })
  const classes = catalog.data?.classes
  const totals = [
    { label: 'Saved predictions', value: count(items.length), icon: ScanLine, caption: 'In this browser' },
    { label: 'Supported crops', value: classes ? count(new Set(classes.map(item => item.crop)).size) : '—', icon: Leaf, caption: 'Active model catalog' },
    { label: 'Disease classes', value: classes ? count(classes.filter(item => !item.healthy).length) : '—', icon: Layers3, caption: 'Crop and condition pairs' },
  ]
  const byDay = new Map<string, number>()
  for (const item of items) {
    const key = dayKey(new Date(item.createdAt))
    byDay.set(key, (byDay.get(key) ?? 0) + 1)
  }
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    return { day: date.toLocaleDateString(undefined, { weekday: 'short' }), scans: byDay.get(dayKey(date)) ?? 0 }
  })
  const weekly = days.reduce((total, day) => total + day.scans, 0)

  return <>
    <section className="dashboard-hero" aria-labelledby="dashboard-heading">
      <div className="hero-content">
        <h1 id="dashboard-heading">Crop health overview</h1>
        <p>Analyze a leaf photo for signs of crop disease and review your prediction history.</p>
        <Link className="button button-light" to="/detection">Analyze a leaf <ArrowRight size={17} /></Link>
      </div>
    </section>

    <div className="stats">
      {totals.map(({ label, value, icon: Icon, caption }) => <section className="card stat" key={label}>
        <div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={19} aria-hidden="true" /></div></div>
        <strong>{value}</strong><small>{caption}</small>
      </section>)}
    </div>
    <div className="dashboard-grid">
      <section className="card">
        <div className="card-heading"><div><h2>Prediction activity</h2><p>Saved scans over the past 7 days</p></div><Activity size={19} /></div>
        {weekly ? <Suspense fallback={<Loading label="Loading activity chart…" />}><ActivityChart days={days} /></Suspense>
          : <Empty title="No scans this week">Your saved predictions will appear here.</Empty>}
      </section>
      <section className="card">
        <div className="card-heading"><div><h2>Recent predictions</h2><p>Latest results from this browser</p></div>
          <Link className="text-link" to="/history">View history <ArrowRight size={15} /></Link>
        </div>
        {items.length ? <PredictionTable items={items.slice(0, 5)} /> :
          <Empty title="No predictions yet" action={<OpenDetection />}>Analyze a leaf to save your first result.</Empty>}
      </section>
    </div>
  </>
}
