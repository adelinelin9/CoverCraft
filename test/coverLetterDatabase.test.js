import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { CoverLetterDatabase } from '../src/services/coverLetterDatabase.ts'
import { FakeIndexedDB } from './helpers/fakeIndexedDB.js'

const input = {
  title: 'Software Engineer',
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
