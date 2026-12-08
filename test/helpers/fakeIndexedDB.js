class FakeRequest {
  constructor() {
    this.result = undefined
    this.error = null
    this.onsuccess = null
    this.onerror = null
  }
}

class FakeTransaction {
  constructor(records) {
    this.records = records
    this.pending = 0
    this.error = null
    this.finished = false
    this.completionScheduled = false
    this.oncomplete = null
    this.onerror = null
    this.onabort = null
    queueMicrotask(() => this.scheduleCompletion())
  }

  objectStore() {
    return {
      add: (value) => this.execute(() => {
        if (this.records.has(value.id)) throw new Error('A record with this id already exists.')
        this.records.set(value.id, structuredClone(value))
        return value.id
      }),
      put: (value) => this.execute(() => {
        this.records.set(value.id, structuredClone(value))
        return value.id
      }),
      get: (id) => this.execute(() => structuredClone(this.records.get(id))),
      getAll: () => this.execute(() => [...this.records.values()].map((record) => structuredClone(record))),
      delete: (id) => this.execute(() => { this.records.delete(id) }),
    }
  }

  execute(operation) {
    const request = new FakeRequest()
    this.pending += 1
    queueMicrotask(() => {
      if (this.finished) return
      try {
        request.result = operation()
        request.onsuccess?.()
      } catch (error) {
        request.error = error
        request.onerror?.()
        this.abort(error)
        return
      }
      this.pending -= 1
      this.scheduleCompletion()
    })
    return request
  }

  scheduleCompletion() {
    if (this.pending !== 0 || this.finished || this.completionScheduled) return
    this.completionScheduled = true
    queueMicrotask(() => {
      this.completionScheduled = false
      if (this.pending !== 0 || this.finished) return
      this.finished = true
      this.oncomplete?.()
    })
  }

  abort(error) {
    if (this.finished) return
    this.error = error
    this.finished = true
    this.onabort?.()
  }
}

class FakeDatabase {
  constructor(stores) {
    this.stores = stores
    this.objectStoreNames = {
      contains: (name) => this.stores.has(name),
    }
  }

  createObjectStore(name) {
    this.stores.set(name, new Map())
    return { createIndex: () => ({}) }
  }

  transaction(name) {
    const records = this.stores.get(name)
    if (!records) throw new Error(`Unknown object store: ${name}`)
    return new FakeTransaction(records)
  }

  close() {}
}

export class FakeIndexedDB {
  constructor() {
    this.stores = new Map()
  }

  open() {
    const request = new FakeRequest()
    request.onupgradeneeded = null
    request.onblocked = null
    queueMicrotask(() => {
      const database = new FakeDatabase(this.stores)
      request.result = database
      if (this.stores.size === 0) request.onupgradeneeded?.()
      request.onsuccess?.()
    })
    return request
  }
}
