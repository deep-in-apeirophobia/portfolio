import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canPin, projectToKeep, jumpPlan, pageTarget, JUMP_MS, LONG_JUMP_MS, HEADING_PX, rowHeight, topPad, listPosition, projectAt, STEP, THREADS, threadPin, threadProgress, threadRest } from './pinning.ts'

test('seven projects pin on a short laptop and a desktop', () => {
	assert.equal(canPin(1280, 700, 7), true)
	assert.equal(canPin(1440, 900, 7), true)
})

test('phones, narrow windows and short windows get the plain list', () => {
	assert.equal(canPin(390, 844, 7), false)
	assert.equal(canPin(899, 900, 7), false)
	assert.equal(canPin(1280, 639, 7), false)
})

test('a longer list needs a taller window before it pins', () => {
	assert.equal(canPin(1280, 700, 10), false)
	assert.equal(canPin(1280, 820, 10), true)
})

test('a single project is never pinned', () => {
	assert.equal(canPin(1440, 900, 1), false)
})

test('list position is clamped to the list', () => {
	assert.equal(listPosition(-50, 1000, 7), 0)
	assert.equal(listPosition(1000 * STEP * 2.5, 1000, 7), 2.5)
	assert.equal(listPosition(99999, 1000, 7), 6)
})

test('the project changes past half-way, not on it', () => {
	assert.equal(projectAt(0.5, 0), 0)
	assert.equal(projectAt(0.55, 0), 0)
	assert.equal(projectAt(0.57, 0), 1)
})

test('resting near the line does not flip the project back', () => {
	// Went from 0 to 1 at 0.57; drifting back to 0.5 or 0.45 keeps showing 1.
	assert.equal(projectAt(0.5, 1), 1)
	assert.equal(projectAt(0.45, 1), 1)
	assert.equal(projectAt(0.43, 1), 0)
})

test('the first position shows the nearest project', () => {
	assert.equal(projectAt(3.4, -1), 3)
})

test('a jump across several rows lands on the nearest project', () => {
	assert.equal(projectAt(5.9, 1), 6)
})

test('thread pins span the list from the first row to the last', () => {
	assert.equal(threadPin(0, 7), 0)
	assert.equal(threadPin(THREADS - 1, 7), 600)
	assert.equal(threadPin(THREADS - 1, 2), 100)
})

test('free ends gather around the active row', () => {
	for (let i = 0; i < THREADS; i++) {
		assert.ok(Math.abs(threadRest(i, 3) - 300) <= 18)
	}
})

test('every thread starts and ends a move exactly in place', () => {
	for (let i = 0; i < THREADS; i++) {
		assert.equal(threadProgress(i, 0), 0)
		assert.equal(threadProgress(i, 1), 1)
	}
})

test('rows fit on screen however many there are and however tall the window is', () => {
	for (const height of [640, 700, 768, 900, 1080, 1440, 2160]) {
		for (const rows of [2, 5, 7, 10, 14, 20]) {
			if (!canPin(1920, height, rows)) continue
			const bottom = topPad(height) + HEADING_PX + rows * rowHeight(height, rows)
			assert.ok(bottom <= height - 24, `${rows} rows at ${height}px end at ${bottom}`)
		}
	}
	assert.equal(canPin(1920, 1080, 10), true)
	assert.equal(canPin(1920, 1080, 20), false)
})

test('a layout change stays on the project on screen, not on focus left elsewhere', () => {
	const base = { pinned: true, inside: true, showing: 5, reading: -1, held: -1, heldInView: false }
	// Pinned and filling the window: the project showing, whatever has focus.
	assert.equal(projectToKeep(base), 5)
	assert.equal(projectToKeep({ ...base, held: 1, heldInView: true }), 5)
	// Pinned layout scrolled away (at the hero or the footer): the page stays put,
	// even with focus still on a row that was clicked earlier.
	assert.equal(projectToKeep({ ...base, inside: false }), -1)
	assert.equal(projectToKeep({ ...base, inside: false, held: 4, heldInView: false }), -1)
	assert.equal(projectToKeep({ ...base, inside: false, held: 4, heldInView: true }), 4)
	// Plain list: focus on screen, else the reading line, else nothing.
	const list = { pinned: false, inside: false, showing: -1, reading: 3, held: -1, heldInView: false }
	assert.equal(projectToKeep(list), 3)
	assert.equal(projectToKeep({ ...list, held: 1, heldInView: true }), 1)
	assert.equal(projectToKeep({ ...list, held: 1, heldInView: false }), 3)
	assert.equal(projectToKeep({ ...list, reading: -1, held: 1, heldInView: false }), -1)
})

test('a jump is eased whole when the frame is still, and slides the frame in first when it is not', () => {
	// Frame filling a 900px window, on the first project: to the last of seven.
	assert.deepEqual(jumpPlan(0, 2520, 900, 6), { total: 1620, seen: 1620, duration: JUMP_MS })
	// Frame 300px short of arriving: those 300px are what is seen.
	const arriving = jumpPlan(300, 2820, 900, 3)
	assert.equal(arriving.total, 300 + 3 * 270)
	assert.equal(arriving.seen, 300)
	assert.equal(arriving.duration, 660)
	// Frame 300px into leaving: back up by 300, then the rest.
	const leaving = jumpPlan(-1920, 600, 900, 3)
	assert.equal(leaving.seen, -300)
	assert.equal(leaving.total, -1920 + 810)
	// A long way off: never slower than the cap.
	assert.equal(jumpPlan(800, 3320, 900, 0).duration, LONG_JUMP_MS)
})

test('page keys move one project inside the frame and do not overshoot on the way in', () => {
	const inside = { top: -540, bottom: 1980, tall: 900, showing: 2, rows: 7 }
	assert.equal(pageTarget(1, inside), 3)
	assert.equal(pageTarget(-1, inside), 1)
	// At either end the browser scrolls on out of the section.
	assert.equal(pageTarget(1, { ...inside, top: -1620, bottom: 900, showing: 6 }), -1)
	assert.equal(pageTarget(-1, { ...inside, top: 0, bottom: 2520, showing: 0 }), -1)
	// Arriving from above within a page: the first project. From below: the last.
	assert.equal(pageTarget(1, { ...inside, top: 400, bottom: 2920, showing: 0 }), 0)
	assert.equal(pageTarget(-1, { ...inside, top: -2000, bottom: 520, showing: 6 }), 6)
	// Further away than a page, or moving away from the section: leave it alone.
	assert.equal(pageTarget(1, { ...inside, top: 1200, bottom: 3720, showing: 0 }), -1)
	assert.equal(pageTarget(-1, { ...inside, top: 400, bottom: 2920, showing: 0 }), -1)
	assert.equal(pageTarget(1, { ...inside, top: -2000, bottom: 520, showing: 6 }), -1)
})
