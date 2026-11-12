import { sniffImageType } from '@/lib/image'

const BASE = 'https://gen.pollinations.ai'

export const MODEL = 'openai/gpt-image-2.6-flare'
export const MODEL_LABEL = 'GPT Image 2.6 Flare'
export const KEYS_URL = 'https://enter.pollinations.ai/keys'

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'PAYMENT_REQUIRED'
  | 'RATE_LIMITED'
  | 'CONTENT_BLOCKED'
  | 'IMAGE_TOO_LARGE'
  | 'BAD_IMAGE'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'ABORTED'
  | 'SERVER'
  | 'EMPTY'
  | 'UNKNOWN'

export class ApiError extends Error {
  code: ApiErrorCode
  status: number
  fixUrl?: string

  constructor(
    code: ApiErrorCode,
    message: string,
    status = 0,
    fixUrl?: string,
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.fixUrl = fixUrl
  }
}

type RawError = {
  status?: number
  error?: { code?: string; message?: string; fixUrl?: string }
  message?: string
}

function describe(status: number, raw: RawError | null): ApiError {
  const apiCode = raw?.error?.code ?? ''
  const apiMessage = raw?.error?.message ?? raw?.message ?? ''
  const fixUrl = raw?.error?.fixUrl

  if (status === 401 || apiCode === 'UNAUTHORIZED')
    return new ApiError(
      'UNAUTHORIZED',
      'That API key was rejected. Check it is a secret key starting with "sk_" and that it is still active.',
      status,
      fixUrl ?? KEYS_URL,
    )

  if (status === 402 || /budget|balance|insufficient|payment/i.test(apiCode))
    return new ApiError(
      'PAYMENT_REQUIRED',
      apiMessage ||
        'This key does not have enough Pollen for GPT Image 2.6 Flare. Top up or raise the key budget.',
      status,
      fixUrl ?? KEYS_URL,
    )

  if (status === 429)
    return new ApiError(
      'RATE_LIMITED',
      'Rate limit reached. Wait a few seconds and generate again.',
      status,
      fixUrl,
    )

  if (/content_blocked|content_policy/i.test(apiCode))
    return new ApiError(
      'CONTENT_BLOCKED',
      'The model declined this image. Try a different photo — a clear, well-lit picture of one person works best.',
      status,
      fixUrl,
    )

  if (/image_too_large/i.test(apiCode))
    return new ApiError(
      'IMAGE_TOO_LARGE',
      'That photo is too large for the model. Try a smaller or more compressed image.',
      status,
      fixUrl,
    )

  if (
    /failed_to_download_image|invalid_image_url|unsupported_image_media_type/i.test(
      apiCode,
    )
  )
    return new ApiError(
      'BAD_IMAGE',
      'The model could not read that photo. Try a JPEG, PNG or WebP image.',
      status,
      fixUrl,
    )

  if (status >= 500)
    return new ApiError(
      'SERVER',
      'The image service had a problem. This is usually temporary — try again.',
      status,
      fixUrl,
    )

  return new ApiError(
    'UNKNOWN',
    apiMessage || `Request failed (${status}).`,
    status,
    fixUrl,
  )
}

async function readError(res: Response): Promise<ApiError> {
  let raw: RawError | null = null
  try {
    raw = (await res.json()) as RawError
  } catch {
    raw = null
  }
  return describe(res.status, raw)
}

export type GenerateArgs = {
  apiKey: string
  prompt: string
  imageDataUrl: string
  size: string
  quality: 'medium' | 'high'
  seed: number
  signal: AbortSignal
}

export type GenerateResult = {
  blob: Blob
  mimeType: string
  revisedPrompt?: string
  totalTokens?: number
}

export async function generateHeadshot({
  apiKey,
  prompt,
  imageDataUrl,
  size,
  quality,
  seed,
  signal,
}: GenerateArgs): Promise<GenerateResult> {
  let res: Response
  try {
    res = await fetch(`${BASE}/v1/images/edits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        image: [{ image_url: imageDataUrl }],
        n: 1,
        size,
        quality,
        seed,
        response_format: 'b64_json',
      }),
      signal,
    })
  } catch (err) {
    if (signal.aborted) throw new ApiError('ABORTED', 'Generation cancelled.')
    throw new ApiError(
      'NETWORK',
      err instanceof Error && err.message
        ? `Could not reach the image service. ${err.message}`
        : 'Could not reach the image service. Check your connection.',
    )
  }

  if (!res.ok) throw await readError(res)

  let payload: {
    data?: { b64_json?: string; url?: string; media_type?: string; revised_prompt?: string }[]
    usage?: { total_tokens?: number }
  }
  try {
    payload = await res.json()
  } catch {
    throw new ApiError('UNKNOWN', 'The service returned an unreadable response.')
  }

  const item = payload.data?.[0]
  if (!item) throw new ApiError('EMPTY', 'The service returned no image.')

  const mimeType = item.media_type?.startsWith('image/')
    ? item.media_type
    : 'image/png'

  if (item.b64_json) {
    const blob = base64ToBlob(item.b64_json, mimeType)
    return {
      blob,
      mimeType: blob.type || mimeType,
      revisedPrompt: item.revised_prompt,
      totalTokens: payload.usage?.total_tokens,
    }
  }

  if (item.url) {
    const imageRes = await fetch(item.url, { signal })
    if (!imageRes.ok)
      throw new ApiError('EMPTY', 'The generated image could not be downloaded.')
    const raw = await imageRes.blob()
    const head = new Uint8Array(await raw.slice(0, 12).arrayBuffer())
    const blob = new Blob([raw], {
      type: sniffImageType(head) ?? raw.type ?? mimeType,
    })
    return {
      blob,
      mimeType: blob.type || mimeType,
      revisedPrompt: item.revised_prompt,
      totalTokens: payload.usage?.total_tokens,
    }
  }

  throw new ApiError('EMPTY', 'The service returned no image data.')
}

function base64ToBlob(b64: string, mimeType: string): Blob {
  const raw = b64.includes(',') && b64.startsWith('data:') ? b64.split(',')[1] : b64
  const binary = atob(raw)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: sniffImageType(bytes) ?? mimeType })
}

export async function fetchBalance(
  apiKey: string,
  signal?: AbortSignal,
): Promise<number> {
  const res = await fetch(`${BASE}/account/balance`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal,
  })
  if (!res.ok) throw await readError(res)
  const data = (await res.json()) as { balance?: number }
  if (typeof data.balance !== 'number')
    throw new ApiError('UNKNOWN', 'Balance was not returned for this key.')
  return data.balance
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2_147_483_647)
}