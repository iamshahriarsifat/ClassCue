import {test} from 'node:test'
import assert from 'node:assert/strict'
import {canAccept, checkBooking, FormError, schedule} from '../../web/core.js'

const [slot] = schedule({
  date:'2027-01-04', from:'17:00', to:'18:00', everyone:false, assigned:['first']
}, 0)

test('only the selected student can take a private slot before it starts', () => {
  const choose = (uid, now) => checkBooking(slot, uid, false, false, now)
  assert.doesNotThrow(() => choose('first', slot.start - 1))
  assert.throws(() => choose('other', slot.start - 1), FormError)
  assert.throws(() => choose('first', slot.start), FormError)
})

test('a student cannot take a filled time or cancel a confirmed class', () => {
  const full = {...slot, everyone:true, count:1}
  assert.throws(() => checkBooking(full, 'other', false, false, 0), FormError)
  assert.throws(() => checkBooking(full, 'first', true, true, 0),
    {message:'শুধু শিক্ষক এই কাজটি করতে পারেন।'})
})

test('a request can reuse only a matching, eligible, open slot', () => {
  const request = {uid:'first', start:slot.start, end:slot.end}
  assert.equal(canAccept(request, []), null)
  assert.equal(canAccept(request, [slot]), slot)
  assert.throws(() => canAccept({...request, uid:'other'}, [slot]), FormError)
  assert.throws(() => canAccept({...request, end:slot.end + 60000}, [slot]), FormError)
  assert.throws(() => canAccept(request, [{...slot, count:1}]), FormError)
})
