import { LOOK_BY_ID, type LookId } from './looks'
import { normalizeSettings, type Settings } from './prompt'

const DB_NAME = 'aperture-headshots'
const DB_VERSION = 1
const META = 'shots'
const BLOBS = 'blobs'
const MAX_SHOTS = 20

export type ShotMeta = {
  id: string
  createdAt: number
  lookId: LookId
  lookName: string
  settings: Settings
  seed: number
  width: number
  height: number
  sourceName: string
  thumb: Blob
}

export type ShotBlobs = {
  id: string
  blob: Blob
  sourceBlob: Blob
}

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(META)) {
        const store = db.createObjectStore(META, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt')
      }
      if (!db.objectStoreNames.contains(BLOBS))
        db.createObjectStore(BLOBS, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB unavailable'))
  })
  return dbPromise
}

function tx<T>(
  store: string | string[],
  mode: IDBTransactionMode,
  run: (t: IDBTransaction) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode)
        const req = run(t)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
        t.onabort = () => reject(t.error)
      }),
  )
}

function field(raw: object, key: string): unknown {
  return Reflect.get(raw, key)
}

/** Takes made by the previous, differently-named version are still takes. */
function toShotMeta(raw: unknown): ShotMeta | null {
  if (typeof raw !== 'object' || raw === null) return null

  const id = field(raw, 'id')
  const createdAt = field(raw, 'createdAt')
  const thumb = field(raw, 'thumb')
  const settings = normalizeSettings(field(raw, 'settings'))
  const width = Number(field(raw, 'width'))
  const height = Number(field(raw, 'height'))

  if (typeof id !== 'string' || typeof createdAt !== 'number') return null
  if (!(thumb instanceof Blob) || !Number.isFinite(width)) return null

  return {
    id,
    createdAt,
    lookId: settings.look,
    lookName: LOOK_BY_ID[settings.look].name,
    settings,
    seed: Number(field(raw, 'seed')) || 0,
    width,
    height: Number.isFinite(height) ? height : Math.round(width * 1.5),
    sourceName:
      typeof field(raw, 'sourceName') === 'string'
        ? String(field(raw, 'sourceName'))
        : 'photo',
    thumb,
  }
}

export async function listShots(): Promise<ShotMeta[]> {
  const all = await tx<unknown[]>(META, 'readonly', (t) =>
    t.objectStore(META).getAll(),
  )
  return all
    .map(toShotMeta)
    .filter((s): s is ShotMeta => s !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export async function getShotBlobs(id: string): Promise<ShotBlobs | undefined> {
  return tx<ShotBlobs | undefined>(BLOBS, 'readonly', (t) =>
    t.objectStore(BLOBS).get(id),
  )
}

async function write(
  run: (meta: IDBObjectStore, blobs: IDBObjectStore) => void,
): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction([META, BLOBS], 'readwrite')
    run(t.objectStore(META), t.objectStore(BLOBS))
    t.oncomplete = () => resolve()
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

export async function addShot(
  meta: ShotMeta,
  blobs: Omit<ShotBlobs, 'id'>,
): Promise<void> {
  await write((m, b) => {
    m.put(meta)
    b.put({ id: meta.id, ...blobs })
  })

  const excess = (await listShots()).slice(MAX_SHOTS)
  if (excess.length) await Promise.all(excess.map((s) => deleteShot(s.id)))
}

export async function deleteShot(id: string): Promise<void> {
  await write((m, b) => {
    m.delete(id)
    b.delete(id)
  })
}

export async function clearShots(): Promise<void> {
  await write((m, b) => {
    m.clear()
    b.clear()
  })
}

export async function makeThumb(blob: Blob, edge = 220): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale)),
  )
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return blob
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 })
}