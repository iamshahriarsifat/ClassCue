import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FormError} from '../../web/core.js'
import {MAX_FILE, prepareFile, validateFile} from '../../web/files.js'

const header = new TextEncoder().encode('%PDF-1.7')
const file = new File([header], 'notes.PDF')

test('private documents need recipients and public ones clear previous selections', async () => {
  await assert.rejects(prepareFile(file, 'Notes', false, []), FormError)
  const direct = await prepareFile(file, ' Notes ', false, ['first'])
  assert.equal(direct.title, 'Notes')
  assert.equal(direct.everyone, false)
  assert.deepEqual(direct.assigned, ['first'])
  const shared = await prepareFile(file, 'Notes', true, ['first'])
  assert.deepEqual(shared.assigned, [])
})

test('file names and signatures must agree', () => {
  assert.doesNotThrow(() => validateFile('নোট.PDF', header))
  for (const name of ['notes.png', 'notes.pdf.txt', '../notes.pdf', 'notes\u202e.pdf']) {
    assert.throws(() => validateFile(name, header), FormError)
  }
})

test('a file can be exactly 5 MiB but cannot be larger or empty', () => {
  assert.equal(MAX_FILE, 5 * 1024 * 1024)
  const bytes = new Uint8Array(MAX_FILE + 1)
  bytes.set(header)
  assert.doesNotThrow(() => validateFile(file.name, bytes.subarray(0, MAX_FILE)))
  assert.throws(() => validateFile(file.name, bytes), FormError)
  assert.throws(() => validateFile(file.name, new Uint8Array()), FormError)
})
