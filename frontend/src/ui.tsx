import type { ReactNode } from 'react'
import { ArrowUpRight, CircleAlert, Leaf, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { HistoryItem } from './history'

export const percent = (value: number) => (value * 100).toFixed(1) + '%'
export const count = (value: number) => new Intl.NumberFormat().format(value)
export const dateTime = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="page-heading"><h1>{title}</h1>{children && <p>{children}</p>}</div>
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty">
    <div className="empty-icon"><Leaf aria-hidden="true" size={22} /></div>
    <strong>{title}</strong><p>{children}</p>{action}
  </div>
}

export function ErrorNote({ message }: { message: string }) {
  return <div className="error-note" role="alert"><CircleAlert aria-hidden="true" size={20} /><span>{message}</span></div>
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="loading" role="status"><LoaderCircle size={18} aria-hidden="true" />{label}</div>
}

export function OpenDetection() {
  return <Link className="button button-outline" to="/detection">Open detection <ArrowUpRight size={16} /></Link>
}

export function PredictionTable({ items, showVersion = false }: { items: HistoryItem[]; showVersion?: boolean }) {
  return <div className="table-scroll"><table>
    <thead><tr><th>Condition</th><th>Crop</th><th>Score</th><th>Scanned {showVersion ? 'at' : ''}</th>{showVersion && <th>Model</th>}</tr></thead>
    <tbody>{items.map(({ id, createdAt, result }) => <tr key={id}>
      <td><strong>{result.prediction.condition}</strong>{result.uncertain && <span className="uncertainty-pill">Uncertain</span>}</td>
      <td>{result.prediction.crop}</td><td className="numeric">{percent(result.prediction.score)}</td>
      <td><time dateTime={createdAt}>{dateTime(createdAt)}</time></td>
      {showVersion && <td><code>{result.model_version}</code></td>}
    </tr>)}</tbody>
  </table></div>
}
