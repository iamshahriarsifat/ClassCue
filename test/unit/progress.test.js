import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activeLearners, FormError, lectureStatus} from '../../web/core.js'

test('the tutor sets each lecture count independently in either script', () => {
  const status = lectureStatus({total:' ১২ ', completed:'7', remaining:'৩'})
  assert.deepEqual(status, {total:12, completed:7, remaining:3})
  assert.deepEqual(lectureStatus({completed:'০', remaining:' '}),
    {total:null, completed:0, remaining:null})
})

test('invalid counts do not get rounded or silently saved', () => {
  for (const total of ['-1', '1.5', '৩টি', '9007199254740992']) {
    assert.throws(() => lectureStatus({total}), FormError)
  }
})

test('restoring a student brings back their original progress', () => {
  const status = lectureStatus({total:10, completed:4, remaining:6})
  const student = {id:'first', archived:true, status}
  const others = [{id:'active'}, {id:'retired', deleting:true}]
  assert.deepEqual(activeLearners([student, ...others]), [others[0]])
  const restored = {...student, archived:false}
  assert.deepEqual(activeLearners([restored, ...others]).map(s => s.id), ['first', 'active'])
  assert.deepEqual(restored.status, {total:10, completed:4, remaining:6})
})
