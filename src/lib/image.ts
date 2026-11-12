export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
export const MAX_EDGE = 1536

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

export type SourceImage = {
  blob: Blob
  dataUrl: string
  width: number
  height: number
  name: string
}

export class ImageError extends Error {}

// Providers routinely label JPEG bytes as image/png, so trust the magic bytes
// rather than the declared type whenever the real format decides the outcome.
export function sniffImageType(bytes: Uint8Array): string | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return 'image/png'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return 'image/jpeg'
  if (bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50)
    return 'image/webp'
  return null
}

export async function readImageFile(file: File): Promise<SourceImage> {
  if (!file.type.startsWith('image/'))
    throw new ImageError('That file is not an image. Use a JPEG, PNG or WebP photo.')

  if (file.type && !ACCEPTED.includes(file.type) && file.type !== 'image/heic')
    throw new ImageError(
      `${file.type.replace('image/', '').toUpperCase()} is not supported. Use JPEG, PNG or WebP.`,
    )

  if (file.size > MAX_UPLOAD_BYTES)
    throw new ImageError(
      `That photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. Keep it under 25 MB.`,
    )

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new ImageError(
      'That image could not be decoded. If it is a HEIC photo from an iPhone, export it as JPEG first.',
    )
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new ImageError('Your browser could not process this image.')
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 })
  const dataUrl = await blobToDataUrl(blob)

  return {
    blob,
    dataUrl,
    width,
    height,
    name: file.name.replace(/\.[^.]+$/, '') || 'photo',
  }
}

export async function readImageUrl(
  url: string,
  name: string,
): Promise<SourceImage> {
  const res = await fetch(url)
  if (!res.ok) throw new ImageError('The sample photo could not be loaded.')
  const blob = await res.blob()
  return readImageFile(new File([blob], `${name}.jpg`, { type: blob.type }))
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new ImageError('Could not read that image.'))
    reader.readAsDataURL(blob)
  })
}

export async function measureBlob(
  blob: Blob,
): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(blob)
  const size = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return size
}

export async function transcode(
  blob: Blob,
  type: 'image/png' | 'image/jpeg',
  quality = 0.94,
): Promise<Blob> {
  const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
  if (sniffImageType(head) === type) return blob
  const bitmap = await createImageBitmap(blob)
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return blob
  }
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvas.convertToBlob({ type, quality })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export async function copyBlobToClipboard(blob: Blob): Promise<void> {
  const png = await transcode(blob, 'image/png')
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}