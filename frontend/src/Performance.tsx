import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getReports, type Epoch, type Evaluation } from './api'
import { count, Empty, ErrorNote, Heading, Loading, percent } from './ui'

function EvaluationPanel({ evaluation }: { evaluation: Evaluation }) {
  const shown = evaluation.per_class.filter(item => item.support > 0)
  const displayedClasses = evaluation.per_class.filter(item =>
    item.support > 0 || evaluation.confusion.some(row => row[item.class_id] > 0))
  return <>
    <div className="stats metric-grid">
      {[['Accuracy', 'accuracy'], ['Macro precision', 'macro_precision'], ['Macro recall', 'macro_recall'], ['Macro F1', 'macro_f1']].map(([label, key]) =>
        <section key={key} className="card stat"><div className="stat-top">{label}</div>
          <strong>{percent(evaluation.metrics[key])}</strong><small>{count(evaluation.samples)} evaluated images</small></section>)}
    </div>
    {evaluation.plantvillage_matched && <div className="card prose-card space-above">
      <h2>Matched PlantVillage comparison</h2><p>Macro F1 on the same classes was {percent(evaluation.plantvillage_matched.metrics.macro_f1)} on PlantVillage
        and {percent(evaluation.metrics.macro_f1)} on PlantDoc.</p>
    </div>}
    <section className="card space-above">
      <div className="card-heading"><div><h2>Per-class performance</h2><p>{evaluation.dataset} · {evaluation.split}</p></div></div>
      <div className="table-scroll"><table><thead><tr><th>Crop</th><th>Condition</th><th>Precision</th><th>Recall</th><th>F1</th><th>Support</th></tr></thead>
        <tbody>{shown.map(row => <tr key={row.class_id}><td>{row.crop}</td><td>{row.condition}</td><td>{percent(row.precision)}</td>
          <td>{percent(row.recall)}</td><td>{percent(row.f1)}</td><td>{count(row.support)}</td></tr>)}</tbody>
      </table></div>
    </section>
    <details className="card disclosure space-above">
      <summary>Confusion matrix</summary>
      <div className="table-scroll"><table className="confusion"><caption>Actual class by row, predicted class by column</caption>
        <thead><tr><th scope="col">Actual / Predicted</th>{displayedClasses.map(entry =>
          <th key={entry.class_id} scope="col">{entry.crop} · {entry.condition}</th>)}</tr></thead>
        <tbody>{shown.map(entry => <tr key={entry.class_id}>
          <th scope="row">{entry.crop} · {entry.condition}</th>{displayedClasses.map(other => {
            const fraction = evaluation.normalized_confusion[entry.class_id][other.class_id]
            return <td key={other.class_id} style={{ background: 'rgba(56, 138, 91, ' + fraction * 0.42 + ')' }}>
              {evaluation.confusion[entry.class_id][other.class_id]}
            </td>
          })}
        </tr>)}</tbody>
      </table></div>
    </details>
  </>
}

function TrainingChart({ history, accuracy = false }: { history: Epoch[]; accuracy?: boolean }) {
  return <section className="card space-above">
    <div className="card-heading"><div><h2>{accuracy ? 'Training accuracy' : 'Training and validation loss'}</h2><p>Selected run by epoch</p></div></div>
    <div className="chart"><ResponsiveContainer width="100%" height={265}>
      <LineChart data={history} margin={{ top: 10, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid vertical={false} stroke="#ebefe9" /><XAxis dataKey="epoch" tickLine={false} />
        <YAxis tickLine={false} /><Tooltip /><Legend />
        <Line dataKey={accuracy ? 'train_accuracy' : 'train_loss'} stroke="#2f764d" strokeWidth={2.5}
          name="Training" type="monotone" dot={false} />
        <Line dataKey={accuracy ? 'validation_accuracy' : 'validation_loss'} stroke="#9e7544" strokeWidth={2.5}
          name="Validation" type="monotone" dot={false} />
      </LineChart>
    </ResponsiveContainer></div>
    <details className="disclosure"><summary>Epoch values</summary><div className="table-scroll"><table>
      <thead><tr><th>Epoch</th><th>Training</th><th>Validation</th></tr></thead>
      <tbody>{history.map(row => <tr key={row.epoch}><td>{row.epoch}</td>
        <td>{accuracy ? percent(row.train_accuracy) : row.train_loss.toFixed(4)}</td>
        <td>{accuracy ? percent(row.validation_accuracy) : row.validation_loss.toFixed(4)}</td>
      </tr>)}</tbody>
    </table></div></details>
  </section>
}

export function Performance() {
  const reports = useQuery({ queryKey: ['reports'], queryFn: getReports })
  const [dataset, setDataset] = useState<'evaluation' | 'external'>('evaluation')
  const data = reports.data
  const selected = data?.[dataset]

  return <>
    <Heading title="Model performance">Evaluation results, training runs, and inference benchmarks.</Heading>
    {reports.isPending && <Loading label="Loading evaluation reports…" />}
    {reports.isError && <ErrorNote message={reports.error.message} />}
    {data && (data.fixture ? <section className="card"><Empty title="Evaluation data unavailable">
      The demo fixture supports testing the workflow. Evaluation requires a trained release.
    </Empty></section> : <>
      <div className="performance-controls">
        <div className="segmented" role="group" aria-label="Evaluation dataset">
          <button aria-pressed={dataset === 'evaluation'} onClick={() => setDataset('evaluation')}>PlantVillage test</button>
          <button aria-pressed={dataset === 'external'} onClick={() => setDataset('external')}>PlantDoc external</button>
        </div><code>{data.model_version}</code>
      </div>
      {selected ? <EvaluationPanel evaluation={selected} /> : <section className="card">
        <Empty title="Report unavailable">This release has no results for the selected dataset.</Empty></section>}
      {data.comparison.length > 0 && <section className="card space-above">
        <div className="card-heading"><div><h2>Model comparison</h2><p>Validation runs on the selected split</p></div></div>
        <div className="table-scroll"><table><thead><tr><th>Run</th><th>Accuracy</th><th>Macro F1</th><th>Weighted F1</th><th>Train time</th><th>Parameters</th><th>Weights</th></tr></thead>
          <tbody>{data.comparison.map(row => <tr key={row.run_id}><td>{row.run_id}</td><td>{percent(row.validation_accuracy)}</td>
            <td>{percent(row.validation_macro_f1)}</td><td>{row.validation_weighted_f1 == null ? '—' : percent(row.validation_weighted_f1)}</td>
            <td>{(row.duration_s / 60).toFixed(1)} min</td><td>{count(row.parameter_count)}</td>
            <td>{(row.weight_bytes / (1024 * 1024)).toFixed(1)} MiB</td></tr>)}</tbody>
        </table></div>
      </section>}
      {data.history.length > 0 && <div className="dashboard-grid"><TrainingChart history={data.history} /><TrainingChart history={data.history} accuracy /></div>}
      {data.benchmarks.length > 0 && <section className="card space-above">
        <div className="card-heading"><div><h2>Inference benchmarking</h2><p>Measured on the listed runtime and batch settings</p></div></div>
        <div className="table-scroll"><table><thead><tr><th>Device</th><th>Stage</th><th>Batch</th><th>Threads</th><th>Mean</th><th>p50</th><th>p95</th><th>Images/s</th></tr></thead>
          <tbody>{data.benchmarks.map(row => <tr key={[row.device, row.stage, row.batch_size, row.threads].join('-')}>
            <td>{row.device}</td><td>{row.stage}</td><td>{row.batch_size}</td><td>{row.threads}</td>
            <td>{row.mean_ms.toFixed(1)} ms</td><td>{row.p50_ms.toFixed(1)} ms</td><td>{row.p95_ms.toFixed(1)} ms</td>
            <td>{row.images_per_s.toFixed(1)}</td></tr>)}</tbody>
        </table></div>
      </section>}
    </>)}
  </>
}
