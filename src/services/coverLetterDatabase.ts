import type { NewSavedCoverLetter, SavedCoverLetter } from '../types'

const DATABASE_NAME = 'covercraft-cover-letters'
const DATABASE_VERSION = 1
const STORE_NAME = 'cover-letters'

function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `letter-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/** Fills in fields added after v1 so old IndexedDB records stay readable. */
function normalizeRecord(record: SavedCoverLetter): SavedCoverLetter {
  return {
    ...record,
    jobTitle: record.jobTitle ?? '',
    company: record.company ?? '',
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('The database request failed.'))
  })
}

function transactionCompleted(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('The database transaction failed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('The database transaction was cancelled.'))
  })
}

export class CoverLetterDatabase {
  private factory: IDBFactory | undefined
  private databasePromise: Promise<IDBDatabase> | null = null

  constructor(factory?: IDBFactory) {
    this.factory = factory ?? globalThis.indexedDB
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (!this.factory) {
      return Promise.reject(new Error('This browser does not support IndexedDB.'))
    }

    return new Promise((resolve, reject) => {
      const request = this.factory!.open(DATABASE_NAME, DATABASE_VERSION)

      request.onupgradeneeded = () => {
        const database = request.result
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' })
          store.createIndex('createdAt', 'createdAt')
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Could not open the cover letter database.'))
      request.onblocked = () => reject(new Error('The cover letter database is open in another tab. Close it and try again.'))
    })
  }

  private async database(): Promise<IDBDatabase> {
    if (!this.databasePromise) this.databasePromise = this.openDatabase()
    try {
      return await this.databasePromise
    } catch (error) {
      this.databasePromise = null
      throw error
    }
  }

  async save(input: NewSavedCoverLetter): Promise<SavedCoverLetter> {
    const timestamp = new Date().toISOString()
    const record: SavedCoverLetter = {
      ...input,
      id: createId(),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const database = await this.database()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const completed = transactionCompleted(transaction)
    transaction.objectStore(STORE_NAME).add(record)
    await completed
    return record
  }

  async get(id: string): Promise<SavedCoverLetter | null> {
    const database = await this.database()
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const completed = transactionCompleted(transaction)
    const result = requestResult(
      transaction.objectStore(STORE_NAME).get(id) as IDBRequest<SavedCoverLetter | undefined>,
    )
    const [record] = await Promise.all([result, completed])
    return record ? normalizeRecord(record) : null
  }

  async getAll(): Promise<SavedCoverLetter[]> {
    const database = await this.database()
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const completed = transactionCompleted(transaction)
    const result = requestResult(
      transaction.objectStore(STORE_NAME).getAll() as IDBRequest<SavedCoverLetter[]>,
    )
    const [records] = await Promise.all([result, completed])
    return records
      .map(normalizeRecord)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
  }

  async updateContent(id: string, coverLetter: string): Promise<void> {
    const database = await this.database()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const completed = transactionCompleted(transaction)
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(id)
    let found = false

    request.onsuccess = () => {
      const current = request.result as SavedCoverLetter | undefined
      if (!current) return
      found = true
      store.put({ ...current, coverLetter, updatedAt: new Date().toISOString() })
    }

    await completed
    if (!found) throw new Error('The saved cover letter no longer exists.')
  }

  async updateMeta(id: string, meta: { company: string; jobTitle: string }): Promise<void> {
    const database = await this.database()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const completed = transactionCompleted(transaction)
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(id)
    let found = false

    request.onsuccess = () => {
      const current = request.result as SavedCoverLetter | undefined
      if (!current) return
      found = true
      store.put({ ...current, ...meta })
    }

    await completed
    if (!found) throw new Error('The saved cover letter no longer exists.')
  }

  async delete(id: string): Promise<void> {
    const database = await this.database()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const completed = transactionCompleted(transaction)
    transaction.objectStore(STORE_NAME).delete(id)
    await completed
  }

  async close(): Promise<void> {
    if (!this.databasePromise) return
    const database = await this.databasePromise
    database.close()
    this.databasePromise = null
  }
}

export const coverLetterDatabase = new CoverLetterDatabase()
