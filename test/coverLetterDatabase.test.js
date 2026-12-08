import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { CoverLetterDatabase } from '../src/services/coverLetterDatabase.ts'
import { FakeIndexedDB } from './helpers/fakeIndexedDB.js'

const input = {
  title: 'Software Engineer at Acme Corp',
  jobTitle: 'Software Engineer',
  company: 'Acme Corp',
  coverLetter: 'A generated cover letter.',
  jobDescription: 'Software Engineer\nAcme Corp, New York',
}

test('saves and retrieves a cover letter with created and updated timestamps', async () => {
  const database = new CoverLetterDatabase(new FakeIndexedDB())
  const saved = await database.save(input)

  assert.ok(saved.id.length > 0)
  assert.equal(saved.title, input.title)
  assert.equal(saved.coverLetter, input.coverLetter)
  assert.equal(saved.createdAt, saved.updatedAt)
  assert.ok(!Number.isNaN(Date.parse(saved.createdAt)))
  assert.deepEqual(await database.get(saved.id), saved)
  await database.close()
})

test('edits update content and updatedAt while preserving id and createdAt', async () => {
  const database = new CoverLetterDatabase(new FakeIndexedDB())
  const saved = await database.save(input)
  await delay(5)
  await database.updateContent(saved.id, 'An edited cover letter.')
  const updated = await database.get(saved.id)

  assert.equal(updated.id, saved.id)
  assert.equal(updated.coverLetter, 'An edited cover letter.')
  assert.equal(updated.createdAt, saved.createdAt)
  assert.ok(Date.parse(updated.updatedAt) > Date.parse(saved.updatedAt))
  assert.deepEqual((await database.getAll()).length, 1)
  await database.close()
})

test('lists records newest first and deletes only the selected record', async () => {
  const database = new CoverLetterDatabase(new FakeIndexedDB())
  const oldest = await database.save(input)
  await delay(5)
  const newest = await database.save({ ...input, title: 'Marketing Intern' })

  assert.deepEqual((await database.getAll()).map((letter) => letter.id), [newest.id, oldest.id])
  await database.delete(newest.id)
  assert.equal(await database.get(newest.id), null)
  assert.deepEqual((await database.getAll()).map((letter) => letter.id), [oldest.id])
  await database.close()
})

test('records persist when the database is reopened with the same browser storage', async () => {
  const factory = new FakeIndexedDB()
  const firstConnection = new CoverLetterDatabase(factory)
  const saved = await firstConnection.save(input)
  await firstConnection.close()

  const secondConnection = new CoverLetterDatabase(factory)
  assert.deepEqual(await secondConnection.get(saved.id), saved)
  await secondConnection.close()
})

test('updating a missing record rejects instead of recreating it', async () => {
  const database = new CoverLetterDatabase(new FakeIndexedDB())
  await assert.rejects(database.updateContent('missing-id', 'Replacement'), /no longer exists/)
  await database.close()
})

test('updateMeta updates company and jobTitle without changing other fields', async () => {
  const database = new CoverLetterDatabase(new FakeIndexedDB())
  const saved = await database.save({ ...input, company: '', jobTitle: '' })
  await database.updateMeta(saved.id, { company: 'New Corp', jobTitle: 'Senior Engineer' })
  const updated = await database.get(saved.id)

  assert.equal(updated.company, 'New Corp')
  assert.equal(updated.jobTitle, 'Senior Engineer')
  assert.equal(updated.coverLetter, saved.coverLetter)
  assert.equal(updated.createdAt, saved.createdAt)
  await database.close()
})

test('backward compat: records without company/jobTitle are normalized to empty strings', async () => {
  const factory = new FakeIndexedDB()
  const database = new CoverLetterDatabase(factory)
  const saved = await database.save(input)
  await database.close()

  // Simulate a legacy record by stripping the new fields from the raw store
  const store = factory.stores.get('cover-letters')
  const record = store.get(saved.id)
  delete record.company
  delete record.jobTitle
  store.set(saved.id, record)

  const second = new CoverLetterDatabase(factory)
  const retrieved = await second.get(saved.id)
  assert.equal(retrieved.company, '')
  assert.equal(retrieved.jobTitle, '')
  await second.close()
})
