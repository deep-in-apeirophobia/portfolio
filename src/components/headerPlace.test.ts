import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstHeaderPlace, headerPlace } from './headerPlace.ts'

const move = (was: Parameters<typeof headerPlace>[0], last: number, y: number, held = false) => headerPlace(was, { last, y, height: 96, held })

test('scrolls away with the page and then stays out of sight', () => {
	assert.equal(move('top', 0, 60), 'top')
	assert.equal(move('top', 60, 200), 'away')
	assert.equal(move('away', 200, 900), 'away')
})

test('comes back on the way up, and joins the page again at the top', () => {
	assert.equal(move('away', 900, 800), 'back')
	assert.equal(move('back', 800, 50), 'back')
	assert.equal(move('back', 50, 0), 'top')
	assert.equal(move('back', 800, 900), 'away')
})

test('does not leave while its menu is open or it has focus', () => {
	assert.equal(move('back', 800, 900, true), 'back')
	assert.equal(move('top', 0, 700, true), 'back')
	assert.equal(move('top', 0, 60, true), 'top')
})

test('ignores a trembling finger', () => {
	assert.equal(move('back', 800, 804), null)
	assert.equal(move('away', 800, 796), null)
})

test('starts out of sight on a page opened part of the way down', () => {
	assert.equal(firstHeaderPlace(4269, 96), 'away')
	assert.equal(firstHeaderPlace(40, 96), 'top')
	assert.equal(move('away', 4269, 4109), 'back')
})
