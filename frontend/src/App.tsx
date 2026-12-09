import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, History, Info, LayoutGrid, Leaf, ScanLine, Sprout, Trash2 } from 'lucide-react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { getCatalog, getModel } from './api'
import { Dashboard } from './Dashboard'
import { Detection } from './Detection'
import { useHistory } from './history'
import { Empty, ErrorNote, Heading, Loading, OpenDetection, PredictionTable } from './ui'

const Performance = lazy(() => import('./Performance').then(module => ({ default: module.Performance })))

const NAVIGATION = [
  { route: '/', label: 'Dashboard', icon: LayoutGrid },
  { route: '/detection', label: 'Disease detection', icon: ScanLine },
  { route: '/history', label: 'Prediction history', icon: History },
  { route: '/performance', label: 'Model performance', icon: BarChart3 },
  { route: '/about', label: 'About', icon: Info },
]

function HistoryPage() {
  const { items, clear, temporary } = useHistory()
  const [confirm, setConfirm] = useState(false)
  return <>
    <Heading title="Prediction history">Recent analyses saved in this browser.</Heading>
    {temporary && <ErrorNote message="Browser storage is unavailable. These results will be cleared when you leave." />}
    <section className="card">
      <div className="card-heading"><div><h2>Saved predictions</h2><p>{items.length} of 200 saved results</p></div>
        {items.length > 0 && <button className="button button-outline" onClick={() => setConfirm(true)}><Trash2 size={16} /> Clear history</button>}
      </div>
      {confirm && <div className="confirm" role="group" aria-label="Confirm clearing history">
        <span>Clear every saved prediction from this browser?</span>
        <button className="button button-outline" onClick={() => setConfirm(false)}>Cancel</button>
        <button className="button button-danger" onClick={() => { clear(); setConfirm(false) }}>Clear predictions</button>
      </div>}
      {items.length ? <PredictionTable items={items} showVersion /> :
        <Empty title="No predictions yet" action={<OpenDetection />}>Start a leaf analysis to build your history.</Empty>}
    </section>
  </>
}

function About() {
  const model = useQuery({ queryKey: ['model'], queryFn: getModel })
  const catalog = useQuery({ queryKey: ['classes'], queryFn: getCatalog })
  const crops = new Map<string, string[]>()
  for (const entry of catalog.data?.classes ?? []) {
    const conditions = crops.get(entry.crop) ?? []
    conditions.push(entry.condition)
    crops.set(entry.crop, conditions)
  }
  return <>
    <Heading title="About AgroVision">An end-to-end crop leaf classification project.</Heading>
    <div className="about-grid">
      <section className="card prose-card"><h2>Evaluation methodology</h2>
        <p>AgroVision trains on PlantVillage RGB images. Its split keeps known physical-leaf groups and detected duplicates together. Validation macro F1 guides model selection, followed by a held-out PlantVillage test.</p>
        <p>Compatible Cropped-PlantDoc classes provide a separate external evaluation. PlantDoc uses a different image collection and class coverage.</p>
        <p><a href="https://huggingface.co/datasets/mohanty/PlantVillage" target="_blank" rel="noreferrer">PlantVillage dataset</a> · <a href="https://github.com/pratikkayal/PlantDoc-Dataset" target="_blank" rel="noreferrer">PlantDoc dataset</a></p>
      </section>
      <section className="card prose-card"><h2>Prediction limitations</h2>
        <p>The classifier scores one apparent leaf against a fixed catalog of crop and condition pairs. Poor lighting, unfamiliar crops, multiple leaves, and field backgrounds can change the result.</p>
        <p>Model scores describe the classifier’s output. A high score can still accompany a wrong prediction. This tool is intended for informational use.</p>
      </section>
    </div>
    <section className="card prose-card space-above">
      <h2>Active model and supported classes</h2>
      {model.isPending ? <Loading label="Loading model metadata…" /> :
        model.isError ? <ErrorNote message="The active model catalog is unavailable." /> :
          <>
            <dl className="metadata"><dt>Architecture</dt><dd>{model.data.architecture}</dd>
              <dt>Input size</dt><dd>{model.data.input_width} × {model.data.input_height}</dd>
              <dt>Model version</dt><dd><code>{model.data.model_version}</code></dd>
              <dt>Dataset</dt><dd>{model.data.dataset.dataset ?? '—'}</dd></dl>
            {model.data.fixture && <div className="fixture-notice">The active bundle is a workflow-testing fixture.</div>}
          </>}
      {catalog.isError && !model.isError && <ErrorNote message="The supported-class list could not be loaded." />}
      {crops.size > 0 && <div className="crop-list">{Array.from(crops).map(([crop, conditions]) =>
        <details key={crop}><summary>{crop} <span>{conditions.length}</span></summary>
          <ul>{conditions.map(condition => <li key={condition}>{condition}</li>)}</ul>
        </details>)}</div>}
    </section>
  </>
}

export function App() {
  const { pathname } = useLocation()
  const page = NAVIGATION.find(item => item.route === pathname)
  const model = useQuery({ queryKey: ['model'], queryFn: getModel })
  return <div className="app">
    <a href="#main" className="skip-link">Skip to content</a>
    <aside className="sidebar">
      <Link to="/" className="brand"><span className="brand-mark"><Sprout size={25} strokeWidth={2.3} /></span><span>AgroVision</span></Link>
      <nav aria-label="Main navigation">
        {NAVIGATION.map(({ route, label, icon: Icon }) => <NavLink key={route} to={route} end={route === '/'}>
          <Icon size={19} aria-hidden="true" /><span>{label}</span>
        </NavLink>)}
      </nav>
      <div className="side-footer"><Leaf size={15} /> Local workspace</div>
    </aside>
    <div className="main-area">
      <header className="topbar"><span>{page?.label ?? 'AgroVision'}</span>
        <span className="model-status"><i className={model.data ? 'online' : ''} />
          {model.isPending ? 'Checking model' : model.isError ? 'Model unavailable' : model.data.fixture ? 'Demo fixture' : 'Model ready'}
        </span>
      </header>
      <main className="main-content" id="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/detection" element={<Detection />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/performance" element={<Suspense fallback={<Loading label="Loading performance…" />}><Performance /></Suspense>} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  </div>
}
