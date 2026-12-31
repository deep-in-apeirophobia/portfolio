/** `top`: part of the page. `away`: out of sight above the window. `back`: over the page, at the top of the window. */
export type HeaderPlace = 'top' | 'away' | 'back'

/** Scrolling less than this in one go doesn't count as a change of direction, in px. */
const NUDGE = 6

/**
 * Where the header goes when the page has scrolled from `last` to `y`. `held`
 * is whether it is in use: its menu is open, or it has keyboard focus. Null
 * when the move was too small to say anything, and `last` should stay.
 */
export function headerPlace(was: HeaderPlace, { y, last, height, held }: { y: number, last: number, height: number, held: boolean }): HeaderPlace | null {
	if (y <= 0) return 'top'
	if (Math.abs(y - last) < NUDGE) return null
	// Until it has left the window it scrolls with the page, like anything else on it.
	if (y <= height && was === 'top') return 'top'
	// In use, it comes along over the page instead of being left behind with its menu open.
	if (y < last || held) return 'back'
	return y > height ? 'away' : was
}

/** Where it starts: a link into the page, or a step back, opens it part of the way down. */
export const firstHeaderPlace = (y: number, height: number): HeaderPlace => y > height ? 'away' : 'top'
