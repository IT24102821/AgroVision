import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ImagePlus, ScanLine, TriangleAlert, X } from 'lucide-react'
import { getModel, predict } from './api'
import { useHistory } from './history'
import { Empty, ErrorNote, Heading, Loading, percent } from './ui'

const LIMIT = 8 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function validateFile(file: File) {
  if (file.type ? !IMAGE_TYPES.includes(file.type) : !/\.(jpe?g|png|webp)$/i.test(file.name)) {
    return 'Choose a JPEG, PNG, or WebP image.'
  }
  if (!file.size || file.size > LIMIT) return 'Choose an image between 1 byte and 8 MiB.'
  return null
}

export function Detection() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [dragged, setDragged] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { remember } = useHistory()
  const model = useQuery({ queryKey: ['model'], queryFn: getModel })
  const mutation = useMutation({ mutationFn: predict, onSuccess: remember })
  const result = mutation.data

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function choose(files: FileList | null) {
    if (!files?.length || mutation.isPending) return
    const selected = files[0]
    const error = files.length === 1 ? validateFile(selected) : 'Choose one image per scan.'
    mutation.reset()
    setFeedback(error)
    setFile(error ? null : selected)
    if (input.current) input.current.value = ''
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDragged(false)
    choose(event.dataTransfer.files)
  }

  return <>
    <Heading title="Disease detection">Upload a clear photo of one crop leaf to get a model-assisted prediction.</Heading>
    <div className="detection-grid">
      <section className="card detection-card">
        <h2>Leaf image</h2>
        <input ref={input} id="leaf-image" type="file" aria-label="Leaf image" className="sr-only"
          accept={IMAGE_TYPES.join(',')} onChange={event => choose(event.target.files)} disabled={mutation.isPending} tabIndex={-1} />
        <div className={dragged ? 'drop-area dragging' : 'drop-area'}
          onDragOver={event => { event.preventDefault(); setDragged(true) }} onDragLeave={() => setDragged(false)} onDrop={drop}>
          {file && preview ? <div className="preview">
            <img src={preview} alt="Selected leaf preview" />
            <button className="icon-button remove-image" aria-label="Remove selected image" disabled={mutation.isPending}
              onClick={() => { setFile(null); setFeedback(null); mutation.reset() }}><X size={19} /></button>
          </div> : <div className="upload-empty">
            <div className="empty-icon"><ImagePlus size={25} aria-hidden="true" /></div>
            <strong>Drop a leaf image here</strong>
            <span>JPEG, PNG, or WebP · Up to 8 MiB</span>
            <button className="button button-outline" disabled={mutation.isPending} onClick={() => input.current?.click()}>Browse files</button>
          </div>}
        </div>
        {file && <p className="filename">{file.name} · {(file.size / 1024).toFixed(0)} KiB</p>}
        {feedback && <ErrorNote message={feedback} />}
        <button className="button button-primary" disabled={!file || mutation.isPending}
          onClick={() => file && mutation.mutate(file)}><ScanLine size={18} /> Analyze image</button>
      </section>

      <section className="card detection-card" aria-live="polite">
        <h2>Analysis result</h2>
        {mutation.isPending ? <Loading label="Analyzing leaf image…" /> :
          mutation.isError ? <ErrorNote message={mutation.error.message} /> :
            !result ? <Empty title="No image analyzed">Upload a photo and start an analysis to see the result.</Empty> :
              <div className="result">
                {model.data?.fixture && <div className="fixture-notice">Demo fixture prediction for workflow testing</div>}
                {result.uncertain && <div className="uncertain"><TriangleAlert size={19} /> The model score is below its uncertainty threshold. Try a clearer photo.</div>}
                <div className="result-focus"><div><span>{result.prediction.crop}</span><h3>{result.prediction.condition}</h3></div>
                  <strong>{percent(result.prediction.score)}</strong><small>Model score</small></div>
                {result.top_k.length > 1 && <><h3 className="result-label">Other possibilities</h3>
                  <ul className="alternatives">{result.top_k.slice(1).map(score => <li key={score.class_id}>
                    <span>{score.crop} · {score.condition}</span><strong>{percent(score.score)}</strong>
                  </li>)}</ul></>}
                <dl className="metadata"><dt>Model version</dt><dd><code>{result.model_version}</code></dd>
                  <dt>Processing time</dt><dd>{result.processing_ms.toFixed(1)} ms</dd></dl>
                <p className="fine-print">This is a model-assisted classification for informational use.</p>
              </div>}
      </section>
    </div>
  </>
}
