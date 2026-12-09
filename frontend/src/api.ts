export type Score = { class_id: number; crop: string; condition: string; score: number }
export type Prediction = {
  prediction: Score; top_k: Score[]; uncertain: boolean; processing_ms: number; model_version: string
}
export type CatalogEntry = Omit<Score, 'score'> & { label: string; healthy: boolean }
export type Catalog = { model_version: string; classes: CatalogEntry[] }
export type ModelInfo = {
  architecture: string; model_version: string; num_classes: number; input_width: number
  input_height: number; dataset: { dataset?: string; source?: string; revision?: string; license?: string }
  split_id: string; uncertainty_threshold: number; fixture: boolean
}
export type Epoch = {
  epoch: number; train_loss: number; validation_loss: number
  train_accuracy: number; validation_accuracy: number; validation_macro_f1: number
}
export type ClassMetric = CatalogEntry & { precision: number; recall: number; f1: number; support: number }
export type Evaluation = {
  dataset: string; split: string; split_id: string; samples: number
  metrics: Record<string, number>; per_class: ClassMetric[]; confusion: number[][]
  normalized_confusion: number[][]; scored_classes: number[]
  uncertainty?: { coverage: number; retained_accuracy: number | null }
  plantvillage_matched?: { samples: number; metrics: Record<string, number>; macro_f1_delta: number }
}
export type Comparison = {
  run_id: string; architecture: string; experiment: string; seed: number; duration_s: number
  validation_accuracy: number; validation_macro_f1: number; validation_weighted_f1?: number
  parameter_count: number; weight_bytes: number; cpu_p95_ms?: number
}
export type Benchmark = {
  device: string; batch_size: number; threads: number; stage: string
  mean_ms: number; p50_ms: number; p95_ms: number; images_per_s: number
}
export type Reports = {
  schema_version: number; model_version: string; fixture: boolean
  evaluation: Evaluation | null; external: Evaluation | null
  history: Epoch[]; comparison: Comparison[]; benchmarks: Benchmark[]
}

export class RequestError extends Error {
  constructor(message: string, readonly status: number, readonly requestId?: string) {
    super(message)
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/v1' + path, options)
  } catch {
    throw new RequestError('The analysis service could not be reached. Check that AgroVision is running.', 0)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new RequestError(data?.message ?? 'The analysis service is temporarily unavailable.',
      response.status, data?.request_id)
  }
  if (data === null) throw new RequestError('The service returned an unreadable response.', response.status)
  return data as T
}

export const getCatalog = () => request<Catalog>('/classes')
export const getModel = () => request<ModelInfo>('/model/info')
export const getReports = () => request<Reports>('/model/reports')
export function predict(file: File) {
  const form = new FormData()
  form.append('image', file)
  return request<Prediction>('/predict', { method: 'POST', body: form })
}
