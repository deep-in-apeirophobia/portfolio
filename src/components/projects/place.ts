/**
 * Where the visitor was in the pinned layout, kept for this tab. The server
 * always sends the plain list, and on a reload or a step back the browser
 * puts the scrollbar back before the page becomes pinned and changes height.
 * So the position is noted here while pinned and put back on the first pin,
 * if it is the same address and window size and the page did not start at the top.
 */
const KEY = 'projects-place'
export type Place = { href: string, size: string, y: number, project: number }
export const windowSize = () => `${window.innerWidth}x${window.innerHeight}`

/** Whether the document itself was opened by a link or typed address, and nothing has been restored since. */
let fresh = typeof performance !== 'undefined' && typeof window !== 'undefined'
	&& (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate'

export function notePlace(project: number) {
	fresh = false
	try {
		const place: Place = { href: location.href, size: windowSize(), y: window.scrollY, project }
		sessionStorage.setItem(KEY, JSON.stringify(place))
	} catch { /* storage is off: nothing to keep */ }
}

export function placeToRestore(): Place | null {
	// A new visit to an address asks for that address, wherever this tab was last time.
	if (fresh) return null
	try {
		const place = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Place | null
		return place && place.href === location.href && place.size === windowSize() && window.scrollY > 0 ? place : null
	} catch {
		return null
	}
}

/** For links that ask for a section by name. */
export function forgetPlace() {
	try {
		sessionStorage.removeItem(KEY)
	} catch { /* storage is off: nothing was kept */ }
}
