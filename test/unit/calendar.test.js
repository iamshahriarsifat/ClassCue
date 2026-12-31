import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classReminders} from '../../web/core.js'
import {calendar, parseRequest} from '../../web/extras.js'

const slot = parseRequest({date:'2027-01-01', from:'00:05', to:'01:05'}, 0)

test('class details stay private when exporting to a calendar', () => {
  const full = {...slot, uid:'sample-id', name:'Sample name', comment:'Private note'}
  const actual = calendar(full, 0)
  assert.equal(actual, calendar(slot, 0))
  assert.match(actual, /\r\nCLASS:PRIVATE\r\n/)
  assert.match(actual, /\r\nDTSTART:20261231T180500Z\r\nDTEND:20261231T190500Z\r\n/)
})

test('calendar and in-app alerts both give ten minutes of notice across midnight', () => {
  const due = Date.parse('2026-12-31T23:55:00+06:00')
  const alerts = [{...slot, kind:'booked', changedAt:due - 5000}]
  assert.match(calendar(slot, 0), /\r\nTRIGGER:-PT10M\r\n/)
  assert.deepEqual(classReminders(alerts, due - 1), [])
  assert.equal(classReminders(alerts, due)[0].changedAt, due)
  assert.deepEqual(classReminders(alerts, slot.start), [])
})
