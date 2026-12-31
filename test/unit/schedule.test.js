import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checkAvailability, dateInput, FormError, inWeek, schedule, weekOf} from '../../web/core.js'

const now = Date.parse('2026-12-01T00:00:00Z')
const early = {date:'2027-01-02', from:'00:05', to:'01:05'}

test('a new week starts at midnight on Saturday in GMT+6', () => {
  const midnight = Date.parse('2027-01-01T18:00:00Z')
  assert.equal(weekOf(midnight), midnight)
  assert.equal(weekOf(midnight - 1), Date.parse('2026-12-25T18:00:00Z'))
  assert.equal(inWeek(midnight - 1, midnight), false)
  assert.equal(inWeek(midnight, midnight), true)
  assert.equal(inWeek(Date.parse('2027-01-08T18:00:00Z'), midnight), false)
})

test('weekly slots keep their local date even when UTC is a day behind', () => {
  const slots = schedule({...early, weeks:12}, now)
  assert.equal(slots.length, 12)
  assert.equal(slots[0].start, Date.parse('2027-01-01T18:05:00Z'))
  assert.equal(dateInput(slots[11].start), '2027-03-20')
  assert.throws(() => schedule({...early, weeks:13}, now), FormError)
})

test('adjacent classes fit, but a conflict in a later week blocks the series', () => {
  const slots = schedule({...early, weeks:2}, now)
  const adjacent = schedule({...early, from:'01:05', to:'02:05'}, now)
  assert.doesNotThrow(() => checkAvailability(slots, adjacent))
  const conflict = schedule({...early, date:'2027-01-09', from:'01:04', to:'02:05'}, now)
  assert.throws(() => checkAvailability(slots, conflict), FormError)
  assert.throws(() => checkAvailability([...slots, ...conflict], []), FormError)
})
