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

