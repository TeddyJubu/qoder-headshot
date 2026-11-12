import { useEffect, useState } from 'react'

type Entry = { url: string; refs: number; revoke: ReturnType<typeof setTimeout> | null }

const cache = new WeakMap<Blob, Entry>()

function acquire(blob: Blob) {
  let entry = cache.get(blob)
  if (!entry) {
    entry = { url: URL.createObjectURL(blob), refs: 0, revoke: null }
    cache.set(blob, entry)
  }
  // A StrictMode remount re-acquires before the deferred revoke fires, so the
  // URL the DOM already painted stays valid instead of being fetched again.
  if (entry.revoke !== null) {
    clearTimeout(entry.revoke)
    entry.revoke = null
  }
  entry.refs += 1
  return entry.url
}

function release(blob: Blob) {
  const entry = cache.get(blob)
  if (!entry) return
  entry.refs -= 1
  if (entry.refs > 0) return
  entry.revoke = setTimeout(() => {
    URL.revokeObjectURL(entry.url)
    cache.delete(blob)
  }, 0)
}

export function useObjectUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!blob) {
      setUrl(null)
      return
    }
    setUrl(acquire(blob))
    return () => release(blob)
  }, [blob])

  return url
}