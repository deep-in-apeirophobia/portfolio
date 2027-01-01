/**
 * The arithmetic behind the pinned project index, kept free of the DOM so it
 * can be tested.
 */

/** Scroll distance per project while pinned, as a share of the viewport height. */
export const STEP = 0.3

/** How far past the half-way line, in rows, the scrollbar must go before the project changes. */
export const SLACK = 0.06

/*
 * Sizes below are in px at the usual 16px root font size. The page sets them
 * in rem, so they grow with the visitor's font size, and `canPin` is given
 * the window's size divided by the same factor.
 */

/** A size from this file as CSS. */
export const rem = (px: number) => `${px / 16}rem`

/** Height of the heading row and the gap under it, in px. */
export const HEADING_PX = 104

/** Space kept under the list: the frame's bottom padding and room to breathe, in px. */
export const BELOW_PX = 64

/** The tallest a row gets, in px. */
export const MAX_ROW_PX = 104

/** The shortest a row can be and still hold a name and its caption. */
export const MIN_ROW_PX = 58

/** The height at which the frame's contents start to be centred instead of sitting at the top, in px. */
export const CENTRE_FROM_PX = 768

/** The least space above the heading, in px. */
export const MIN_PAD_PX = 24

const MIN_WIDTH_PX = 900
/** Below this the posters get too small to read, and the plain list shows them larger. */
const MIN_HEIGHT_PX = 700

/** Space above the heading in the pinned frame: a tall window pushes the contents towards its middle. */
export function topPad(height: number): number {
	return Math.max(MIN_PAD_PX, (height - CENTRE_FROM_PX) / 2)
}

/**
 * Height of one row of the list: an equal share of what is left of the window
 * once the padding and heading are taken out, up to a comfortable size. The
 * pinned frame computes the same thing in CSS from the same constants.
 */
export function rowHeight(height: number, rows: number): number {
	return Math.min(MAX_ROW_PX, (height - topPad(height) - HEADING_PX - BELOW_PX) / rows)
}

/**
 * Whether the pinned layout fits this window. It needs two columns, and every
 * project's row has to be on screen at once, so a longer list needs a taller
 * window. Anything smaller gets the plain list.
 */
export function canPin(width: number, height: number, rows: number): boolean {
	if (rows < 2 || width < MIN_WIDTH_PX || height < MIN_HEIGHT_PX) return false
	return rowHeight(height, rows) >= MIN_ROW_PX
}

/** How long a jump to a project takes while the pinned frame is standing still, in ms. */
export const JUMP_MS = 320

/** The longest a jump takes when the frame itself has to slide into place first, in ms. */
export const LONG_JUMP_MS = 700

/**
 * How to scroll to `project` in the pinned layout. `top` and `bottom` are the
 * track's edges relative to the window and `tall` is the frame's height.
 *
 * `total` is the whole scroll. If the frame is not yet filling the window
 * (still arriving, or already leaving), the stretch that brings it into place
 * is the only part anyone sees, so that stretch (`seen`) gets the time, at a
 * gentle pace, and the rest is done in one step behind a frame that no longer
 * moves. Otherwise the whole scroll is eased over the usual time.
 */
export function jumpPlan(top: number, bottom: number, tall: number, project: number): { total: number, seen: number, duration: number } {
	const total = top + project * tall * STEP
	const travel = top > 0 ? top : Math.min(0, bottom - tall)
	if (!travel) return { total, seen: total, duration: JUMP_MS }
	return { total, seen: travel, duration: Math.min(LONG_JUMP_MS, Math.max(JUMP_MS, Math.abs(travel) * 2.2)) }
}

/** How much of the window a browser scrolls for Page Down, Page Up or Space. */
const PAGE = 0.875

/**
 * Which project Page Down or Space (`direction` 1) or Page Up (-1) should go
 * to, or -1 to let the browser scroll as usual. A page of scrolling is more
 * than three projects, so while the frame fills the window these keys move
 * one project, and a press that would carry the frame into place goes to the
 * first project (from above) or the last (from below) instead of past it.
 */
export function pageTarget(direction: 1 | -1, at: { top: number, bottom: number, tall: number, showing: number, rows: number }): number {
	if (at.top <= 1 && at.bottom >= at.tall - 1) {
		const to = at.showing + direction
		return to >= 0 && to < at.rows ? to : -1
	}
	if (direction > 0 && at.top > 0 && at.top <= at.tall * PAGE) return 0
	if (direction < 0 && at.bottom < at.tall && at.bottom >= at.tall * (1 - PAGE)) return at.rows - 1
	return -1
}

/**
 * Which project to stay on when the layout is about to change, or -1 to
 * leave the page where it is.
 *
 * - `pinned`: the layout being left. While it fills the window (`inside`),
 *   the project it is `showing` is the one.
 * - Otherwise a control that has focus and is still on screen decides
 *   (`held`, `heldInView`). Focus left behind on a project that has scrolled
 *   away does not: following it would throw the page somewhere else.
 * - In the plain list, failing that, the project at the reading line
 *   (`reading`, -1 when the list is not there).
 */
export function projectToKeep(now: { pinned: boolean, inside: boolean, showing: number, reading: number, held: number, heldInView: boolean }): number {
	if (now.pinned && now.inside) return now.showing
	if (now.held >= 0 && now.heldInView) return now.held
	return now.pinned ? -1 : now.reading
}

/**
 * Where the scrollbar is in the list, as a fraction: 2.3 is 30% of the way
 * from the third project to the fourth. `scrolled` is how far the top of the
 * section has gone above the top of the window.
 */
export function listPosition(scrolled: number, viewportHeight: number, rows: number): number {
	return Math.min(rows - 1, Math.max(0, scrolled / (viewportHeight * STEP)))
}

/**
 * Which project to show for a position in the list. The project changes
 * half-way between two rows, plus a margin, so resting on the line cannot
 * flip it back and forth. `showing` is -1 before anything is shown.
 */
export function projectAt(position: number, showing: number): number {
	if (showing < 0 || Math.abs(position - showing) > 0.5 + SLACK) return Math.round(position)
	return showing
}

/** Number of threads in the figure beside the list. */
export const THREADS = 41

/** One unit of the figure's height per row, in its own coordinates. */
export const ROW_UNITS = 100

/** How far the gathered ends fan out above and below the active row, in the same units. */
const FAN = 18

/** Where thread `i` is pinned on the left edge: evenly spaced from the first row to the last. */
export function threadPin(i: number, rows: number): number {
	return (i / (THREADS - 1)) * (rows - 1) * ROW_UNITS
}

/** How far right thread `i` reaches: the middle threads furthest, so the free ends form a curve. */
export function threadReach(i: number): number {
	const mid = (THREADS - 1) / 2
	return 39 - 26 * ((i - mid) / mid) ** 2
}

/** Where the free end of thread `i` rests when `active` is the current row. */
export function threadRest(i: number, active: number): number {
	return active * ROW_UNITS + FAN * Math.cos(Math.PI * i / (THREADS - 1))
}

/**
 * How far thread `i` has travelled at time `t` (0 to 1) of a move. Every
 * thread eases in and out; the ones at the ends of the fan run slightly ahead
 * or behind in the middle of the move, so the curve opens out and gathers
 * again on arrival. All of them are at 0 when t is 0 and at 1 when t is 1.
 */
export function threadProgress(i: number, t: number): number {
	const u = i / (THREADS - 1)
	return t * t * (3 - 2 * t) + (u - 0.5) * 5 * t ** 2 * (1 - t) ** 2
}
