import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, choose, settled, type Layer } from './crossfade.ts'

/** What share of the box each item is showing through, from the top layer down. */
function seen(stack: Layer[]): Map<number, number> {
	const out = new Map<number, number>()
	let left = 1
	for (const layer of [...stack].reverse()) {
		out.set(layer.item, left * layer.opacity)
		left *= 1 - layer.opacity
	}
	return out
}
const close = (a: Map<number, number>, b: Map<number, number>) => {
	for (const key of new Set([...a.keys(), ...b.keys()])) assert.ok(Math.abs((a.get(key) ?? 0) - (b.get(key) ?? 0)) < 1e-9, `item ${key}`)
}

test('the first choice is simply shown', () => {
	const stack = choose([], 3)
	assert.deepEqual(stack, [{ item: 3, opacity: 1, target: 1 }])
	assert.equal(settled(stack), true)
})

test('a new choice goes underneath and the old one fades away above it', () => {
	let stack = choose(choose([], 0), 1)
	assert.deepEqual(stack.map(l => l.item), [1, 0])
	stack = advance(stack, 0.25)
	assert.equal(seen(stack).get(0), 0.75)
	assert.equal(seen(stack).get(1), 0.25)
	stack = advance(stack, 0.75)
	assert.deepEqual(stack, [{ item: 1, opacity: 1, target: 1 }])
})

test('choosing never changes what is on screen at that instant', () => {
	let stack = choose([], 0)
	// Forward, back, forward again, on to a third, back to the first: each half-way through.
	for (const item of [1, 0, 1, 2, 0, 2, 1]) {
		const before = seen(stack)
		stack = choose(stack, item)
		close(seen(stack), before)
		stack = advance(stack, 0.3)
	}
})

test('the box is always fully covered', () => {
	let stack = choose([], 0)
	for (const item of [1, 0, 2, 1, 3, 0]) {
		stack = advance(choose(stack, item), 0.4)
		const total = [...seen(stack).values()].reduce((a, b) => a + b, 0)
		assert.ok(Math.abs(total - 1) < 1e-9)
	}
})

test('it ends with only the last choice', () => {
	let stack = choose([], 0)
	for (const item of [1, 0, 2]) stack = advance(choose(stack, item), 0.2)
	stack = advance(stack, 1)
	assert.deepEqual(stack, [{ item: 2, opacity: 1, target: 1 }])
	assert.equal(settled(stack), true)
})
