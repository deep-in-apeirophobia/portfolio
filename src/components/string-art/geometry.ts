/**
 * String-art geometry. Every figure is a list of straight threads in the unit
 * square (0..1 on both axes); the curves only exist as the envelope the
 * threads leave behind, which is the whole point of the motif.
 */
export type Thread = { x1: number, y1: number, x2: number, y2: number }

type Corner = 'tl' | 'tr' | 'bl' | 'br'

/**
 * The classic parabola: pins spaced evenly along two perpendicular edges that
 * meet at `corner`; thread i joins pin i on one edge to pin n-i on the other.
 * `reachX`/`reachY` are the pinned length of each edge as a fraction of the
 * square, and may exceed 1 to let the figure run off the board.
 */
export function cornerEnvelope(corner: Corner, n: number, reachX = 1, reachY = 1): Thread[] {
	const cx = corner === 'tr' || corner === 'br' ? 1 : 0
	const cy = corner === 'bl' || corner === 'br' ? 1 : 0
	const dx = cx === 1 ? -1 : 1
	const dy = cy === 1 ? -1 : 1
	const threads: Thread[] = []
	for (let i = 1; i < n; i++) {
		const t = i / n
		threads.push({
			x1: cx + dx * reachX * t, y1: cy,
			x2: cx, y2: cy + dy * reachY * (1 - t),
		})
	}
	return threads
}

/** Four corner envelopes strung around the centre: the footer's eye, as threads. */
export function eye(n: number): Thread[] {
	const c = 0.5
	const threads: Thread[] = []
	for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
		for (let i = 1; i < n; i++) {
			const t = i / n
			threads.push({ x1: c + sx * 0.5 * t, y1: c, x2: c, y2: c + sy * 0.5 * (1 - t) })
		}
	}
	return threads
}

/**
 * Two vertical rails, left pins paired with right pins in reverse order. With
 * `bias` 1 every thread crosses at the centre; above 1 the waist bends into a
 * curve, which reads more like thread and less like a starburst.
 */
export function twist(n: number, bias = 1.4): Thread[] {
	const threads: Thread[] = []
	for (let i = 0; i <= n; i++) {
		const t = i / n
		threads.push({ x1: 0, y1: t, x2: 1, y2: 1 - Math.pow(t, bias) })
	}
	return threads
}

/** Pins around a circle, pin i joined to pin k·i: k = 2 strings a cardioid. Pin 0 would join itself. */
export function cardioid(n: number, k = 2, r = 0.5): Thread[] {
	const threads: Thread[] = []
	for (let i = 1; i < n; i++) {
		const a = (i / n) * Math.PI * 2
		const b = ((i * k) % n / n) * Math.PI * 2
		threads.push({
			x1: 0.5 + r * Math.cos(a), y1: 0.5 + r * Math.sin(a),
			x2: 0.5 + r * Math.cos(b), y2: 0.5 + r * Math.sin(b),
		})
	}
	return threads
}
