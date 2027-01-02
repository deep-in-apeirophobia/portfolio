import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restores } from './place.ts'

const place = { href: 'https://atrin.dev/#project-nightsky', size: '1440x900', y: 2666, project: 3 }
const now = { href: place.href, size: place.size, y: 2400, fresh: false }

test('a reload or a step back returns to the noted place', () => {
	assert.equal(restores(place, now), true)
})

test('another address, another window size or a page at its top does not', () => {
	assert.equal(restores(place, { ...now, href: 'https://atrin.dev/#projects' }), false)
	assert.equal(restores(place, { ...now, size: '1024x768' }), false)
	assert.equal(restores(place, { ...now, y: 0 }), false)
	assert.equal(restores(null, now), false)
})

test('a new visit asks for its own address, wherever this tab was last time', () => {
	assert.equal(restores(place, { ...now, fresh: true }), false)
})
