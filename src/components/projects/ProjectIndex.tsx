"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react'
import type { Project } from '@/types/project'
import { ListedProject, PinnedPanel } from './ProjectPanel'
import { projectId } from './projectId'
import ProjectTabs from './ProjectTabs'
import ShuttleThreads from './ShuttleThreads'
import { notePlace, placeToRestore, windowSize } from './place'
import { BELOW_PX, canPin, CENTRE_FROM_PX, HEADING_PX, listPosition, MAX_ROW_PX, MIN_PAD_PX, jumpPlan, pageTarget, projectAt, projectToKeep, rem, STEP } from './pinning'
import { useCrossfade } from './useCrossfade'

/** How long one project takes to fade into the next, in ms. */
const FADE = 180

/** Keys that scroll the page. Pressing one during a jump hands the scrollbar back to the visitor. */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])

/** Where in the window, from the top, a project in the plain list counts as the one being read. */
const READING_LINE = 0.2

/** What to put back after the layout changes: the project, and the control that had focus. */
type Kept = { project: number, place: boolean, focus: boolean, part: string | null, pinned: boolean, below: number | null }

/**
 * Makes the address name `project`, so that copying it links to what is on
 * screen. No history entry, no scroll. Next gets no state of ours to mistake
 * for its own, or it would put the old address back later.
 */
function nameInAddress(project: Project) {
	const hash = `#${projectId(project.name)}`
	if (location.hash !== hash) history.replaceState(null, '', hash)
}

const instant = (top: number) => window.scrollTo({ top, behavior: 'instant' })

/** How long after a change of window size the address is left alone, in ms. */
const SETTLE = 400

/**
 * The projects, as an index on the left and one project on the right.
 *
 * Where the window is big enough for every row and a poster, the section
 * holds still for a short stretch of scrolling while the selection walks down
 * the list; rows are also links that go straight to a project. One strung
 * figure runs the length of the list and gathers beside the current row.
 *
 * The server, phones, small windows and browsers without JavaScript get the
 * same projects as a plain list, so pinning is only ever an enhancement.
 * Resizing across the line between the two keeps the visitor on the project
 * they were reading, with the same write-ups open and focus on the same control.
 *
 * `heading` is the section's heading row. It is passed in so it can sit
 * inside the pinned frame and stay on screen with the list.
 */
export default function ProjectIndex({ projects, heading }: { projects: Project[], heading: ReactNode }) {
	const [pinned, setPinned] = useState(false)
	const [active, setActive] = useState(0)
	const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
	/** The picture chosen for each project that has a gallery, by project name. */
	const [views, setViews] = useState<Readonly<Record<string, number>>>({})
	/** The same as `pinned` and `active`, readable inside handlers without waiting for a render. */
	const isPinned = useRef(false)
	const showing = useRef(-1)
	const root = useRef<HTMLDivElement | null>(null)
	const track = useRef<HTMLDivElement | null>(null)
	const list = useRef<HTMLOListElement | null>(null)
	const panels = useRef<HTMLDivElement | null>(null)
	const sticky = useRef<HTMLDivElement | null>(null)
	/** Scrolls to a project; set while pinned. */
	const goTo = useRef<(i: number, began: number) => void>(() => {})
	/** A project whose panel should take focus once it is showing, or -1. */
	const wanted = useRef(-1)
	/** The window size at which the pinned layout was tried and its contents did not fit. */
	const refused = useRef('')
	/** A scroll position to put back when the page first becomes pinned. */
	const returning = useRef<number | null>(null)
	const panelOf = (i: number) => root.current?.querySelector<HTMLElement>(`article[data-project="${i}"]`)
	const rowOf = (i: number) => list.current?.querySelector<HTMLElement>(`li[data-project="${i}"] a`)
	/** The animation frame of a click-to-jump in progress, or 0. */
	const jumping = useRef(0)
	/** While pinned: whether the frame was filling the window when the page last scrolled. */
	const inside = useRef(false)
	const keep = useRef<Kept | null>(null)
	/** In the plain list: the project at the reading line when the page last scrolled, or -1 if the list was not there. */
	const reading = useRef(-1)
	/** How far down the window that project's top was at the last scroll. */
	const readingAt = useRef(0)
	/** In the plain list: the name marked in the row at the top, or -1 before the scripts run. */
	const [marked, setMarked] = useState(-1)
	/** A project that is on its way after its name was tapped. The ones passed meanwhile aren't marked. */
	const bound = useRef(-1)
	/** Once the end of the section is in or above the window: how far down the window it was at the last scroll. Otherwise null. */
	const after = useRef<number | null>(null)
	const rows = projects.length
	/** Set while the layout is changing: at the start, and when the window changes size. */
	const settling = useRef(0)
	/** The address follows the project on screen, but not the ones that go by while the layout is changing. */
	const follow = useCallback((i: number) => {
		if (settling.current || !projects[i]) return
		// Only an address that names one of the projects already.
		if (projects.some(p => location.hash === `#${projectId(p.name)}`)) nameInAddress(projects[i])
	}, [projects])

	const toggle = useCallback((name: string) => setOpened(was => {
		const next = new Set(was)
		if (!next.delete(name)) next.add(name)
		return next
	}), [])
	const choose = useCallback((name: string, view: number) => setViews(was => ({ ...was, [name]: view })), [])
	/** A picture picked in the pinned layout, where an open write-up would cover it. */
	const pick = useCallback((name: string, view: number) => {
		choose(name, view)
		setOpened(was => was.has(name) ? new Set([...was].filter(n => n !== name)) : was)
	}, [choose])

	useEffect(() => {
		// Which project the visitor is on, and which control has focus, read from the
		// layout that is about to be replaced.
		const capture = (next: boolean): Kept | null => {
			const el = root.current
			if (!el) return null
			const focused = el.contains(document.activeElement) ? document.activeElement as HTMLElement : null
			// The project that holds focus, if any: its panel, or its row in the index.
			const owner = focused?.closest<HTMLElement>('[data-project]')
			const held = owner ? Number(owner.dataset.project) : -1
			const box = focused?.getBoundingClientRect()
			const project = projectToKeep({
				pinned: isPinned.current,
				inside: inside.current,
				showing: showing.current,
				reading: reading.current,
				held,
				heldInView: !!box && box.bottom > 0 && box.top < window.innerHeight,
			})
			// Focus goes back to the same control only if it belonged to the project kept.
			const part = held === project ? focused?.dataset.part ?? null : null
			return { project, place: project >= 0, focus: !!focused && project >= 0, part, pinned: next, below: after.current }
		}
		// Noted on every scroll, not when the window changes size: by then the list
		// has already reflowed to the new width and a different project is at the line.
		const note = () => {
			const el = root.current
			if (!el) return
			const line = window.innerHeight * READING_LINE
			const box = el.getBoundingClientRect()
			after.current = box.bottom < window.innerHeight - 1 ? box.bottom : null
			if (isPinned.current) return
			let passed = 0
			el.querySelectorAll('article').forEach((article, i) => { if (article.getBoundingClientRect().top <= line) passed = i })
			setMarked(bound.current >= 0 ? bound.current : passed)
			let project = -1
			// Once the section's end is in the upper half of the window the visitor is
			// reading what follows it, and that end is what gets kept in place.
			if (box.top <= line && box.bottom > window.innerHeight / 2) {
				project = passed
			}
			if (project !== reading.current) follow(project)
			reading.current = project
			readingAt.current = panelOf(project)?.getBoundingClientRect().top ?? 0
		}
		// Whether every panel ends inside the pinned frame. The sizes that decide
		// pinning allow for the text there is now; this catches what they cannot
		// (longer copy, an odd font), so that nothing is ever cut off.
		const fits = () => {
			const frame = sticky.current
			if (!frame) return true
			const limit = frame.getBoundingClientRect().bottom - parseFloat(getComputedStyle(frame).paddingBottom)
			return Math.max(...Array.from(frame.querySelectorAll('article'), article => article.getBoundingClientRect().bottom)) <= limit + 1
		}
		let first = true
		const update = () => {
			// The layout is sized in rem, so a larger font size needs a larger window.
			const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1
			let next = canPin(window.innerWidth / scale, window.innerHeight / scale, rows) && refused.current !== windowSize()
			// Already pinned and the window changed: check it still fits at the new size.
			if (next && isPinned.current && !fits()) {
				refused.current = windowSize()
				next = false
			}
			const place = first && next ? placeToRestore() : null
			first = false
			// Still the plain list, at a new width: everything above has reflowed. Put
			// the project being read back where it was in the window.
			if (!next && !isPinned.current && reading.current >= 0) {
				const article = panelOf(reading.current)
				if (article) instant(window.scrollY + article.getBoundingClientRect().top - readingAt.current)
			}
			if (next === isPinned.current) return
			if (place) {
				keep.current = null
				returning.current = place.y
				isPinned.current = true
				setPinned(true)
				setActive(Math.min(rows - 1, Math.max(0, place.project)))
				return
			}
			const kept = capture(next)
			keep.current = kept
			isPinned.current = next
			setPinned(next)
			// The pinned layout's first paint is already on the project being kept.
			if (next && kept && kept.project >= 0) setActive(kept.project)
		}
		const settle = () => {
			clearTimeout(settling.current)
			settling.current = window.setTimeout(() => {
				settling.current = 0
				follow(isPinned.current ? showing.current : reading.current)
				// The place may have been noted under the old address in the meantime.
				if (isPinned.current) notePlace(showing.current)
			}, SETTLE)
		}
		const onResize = () => {
			settle()
			update()
		}
		// The first look counts as a change too: the list the server sent may be about to become pinned.
		settle()
		note()
		update()
		window.addEventListener('resize', onResize)
		// The layout is sized in rem, so new browser text size is as good as a new window size.
		const ruler = document.body.appendChild(document.createElement('div'))
		ruler.style.cssText = 'position:absolute;width:1rem;visibility:hidden'
		let width = ruler.offsetWidth
		const textSize = new ResizeObserver(() => {
			if (ruler.offsetWidth === width) return
			width = ruler.offsetWidth
			refused.current = ''
			onResize()
		})
		textSize.observe(ruler)
		window.addEventListener('scroll', note, { passive: true })
		return () => {
			clearTimeout(settling.current)
			settling.current = 0
			textSize.disconnect()
			ruler.remove()
			window.removeEventListener('resize', onResize)
			window.removeEventListener('scroll', note)
		}
	}, [rows, follow])

	// After the layout has changed and before it is painted: scroll so the same project is in view.
	useLayoutEffect(() => {
		// If a panel turns out taller than the frame, go back to the list at this
		// window size, before anything is painted.
		const refuse = () => {
			refused.current = windowSize()
			keep.current = null
			returning.current = null
			isPinned.current = false
			setPinned(false)
		}
		const frame = sticky.current
		if (pinned && frame) {
			const limit = frame.getBoundingClientRect().bottom - parseFloat(getComputedStyle(frame).paddingBottom)
			const tallest = Math.max(...Array.from(frame.querySelectorAll('article'), article => article.getBoundingClientRect().bottom))
			if (tallest > limit + 1) return refuse()
		}
		if (pinned && returning.current !== null) {
			instant(returning.current)
			returning.current = null
			return
		}
		const kept = keep.current
		// Only once the layout it was kept for is the one on the page.
		if (!kept || kept.pinned !== pinned) return
		if (kept.place && kept.project >= 0) {
			if (pinned && track.current) {
				instant(window.scrollY + track.current.getBoundingClientRect().top + kept.project * (sticky.current?.clientHeight || window.innerHeight) * STEP)
			} else if (!pinned) {
				const article = panelOf(kept.project)
				if (article) instant(window.scrollY + article.getBoundingClientRect().top - parseFloat(getComputedStyle(article).scrollMarginTop))
			}
		} else if (kept.below !== null && root.current) {
			// The visitor is past the projects. The two layouts differ in height, so keep
			// the end of the section where it was in the window.
			instant(window.scrollY + root.current.getBoundingClientRect().bottom - kept.below)
		}
		if (!pinned) reading.current = kept.place ? kept.project : -1
		if (!kept.focus || kept.project < 0) keep.current = null
	}, [pinned])

	useEffect(() => {
		if (!pinned) return
		let frame = 0
		let noting = 0
		showing.current = -1
		// The frame's own height, which is what the track is sized from. On a touch
		// browser it can differ from the window's while the toolbar is showing.
		const tall = () => sticky.current?.clientHeight || window.innerHeight

		// Where the page was at the last scroll that was looked at.
		let restedAt = window.scrollY
		const show = (i: number) => {
			// The outgoing panel turns inert, which would drop keyboard focus to the top of
			// the page. If focus was inside it, hand it to the row of the project now showing.
			const held = panels.current?.contains(document.activeElement)
			showing.current = i
			setActive(i)
			if (held) rowOf(i)?.focus({ preventScroll: true })
			follow(i)
		}
		const read = () => {
			frame = 0
			const el = track.current
			if (!el) return
			restedAt = window.scrollY
			const box = el.getBoundingClientRect()
			inside.current = box.top <= 1 && box.bottom >= tall() - 1
			if (!noting) noting = window.setTimeout(() => { noting = 0; notePlace(showing.current) }, 200)
			// During a jump the clicked project is already showing; the rows passed on the way are skipped.
			if (jumping.current) return
			const next = projectAt(listPosition(-box.top, tall(), rows), showing.current)
			if (next !== showing.current) show(next)
		}
		const onScroll = () => { if (!frame) frame = requestAnimationFrame(read) }
		// A browser scrolls the page to bring a newly focused control nearer the middle
		// of the window, and here that scroll would change the project under the
		// visitor's hands. Everything in the frame is on screen once it fills the
		// window, so that is all the scroll needs to achieve: keep the project that
		// was showing, and if the frame was already in place, do not move at all.
		const onFocus = (e: FocusEvent) => {
			const el = track.current
			if (!el || jumping.current || Math.abs(window.scrollY - restedAt) <= 1) return
			if (inside.current) return instant(restedAt)
			const box = el.getBoundingClientRect()
			// Coming in from the page above or below, the browser stops as soon as the row
			// shows, at the edge of the window. Go all the way in.
			const arriving = e.target instanceof Element && e.target.matches(':focus-visible')
			if ((arriving || (box.top <= 1 && box.bottom >= tall() - 1)) && showing.current >= 0) {
				instant(window.scrollY + box.top + showing.current * tall() * STEP)
			}
		}
		// The visitor took over mid-jump: stop where we are and follow the scrollbar again.
		const release = () => {
			if (!jumping.current) return
			cancelAnimationFrame(jumping.current)
			jumping.current = 0
			onScroll()
		}
		const go = (i: number, began: number) => {
			const el = track.current
			if (!el) return
			// As when scrolling: the panel being left turns inert, so focus inside it
			// moves to the row of the project being shown instead of being dropped.
			const held = panels.current?.contains(document.activeElement)
			showing.current = i
			setActive(i)
			if (held && wanted.current !== i) rowOf(i)?.focus({ preventScroll: true })
			follow(i)
			cancelAnimationFrame(jumping.current)
			const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
			const from = window.scrollY
			const box = el.getBoundingClientRect()
			const { total, seen, duration } = jumpPlan(box.top, box.bottom, tall(), i)
			const move = (now: number) => {
				const t = still ? 1 : Math.max(0, Math.min(1, (now - began) / duration))
				instant(t < 1 ? from + seen * t * t * (3 - 2 * t) : from + total)
				jumping.current = t < 1 ? requestAnimationFrame(move) : 0
			}
			jumping.current = requestAnimationFrame(move)
		}
		goTo.current = go
		// Tab, Enter and the like are not scrolling, so they leave a jump alone. Neither
		// is Space on a button or field, which presses or types. (On a link it scrolls.)
		const onKey = (e: KeyboardEvent) => {
			if (!SCROLL_KEYS.has(e.key) || e.defaultPrevented) return
			if (e.key === ' ' && e.target instanceof Element && e.target.closest('button, summary, input, textarea, select, [contenteditable]')) return
			const el = track.current
			const paging = e.key === ' ' || e.key === 'PageDown' || e.key === 'PageUp'
			if (paging && el && !e.ctrlKey && !e.metaKey && !e.altKey) {
				const box = el.getBoundingClientRect()
				const direction = e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 1
				const to = pageTarget(direction, { top: box.top, bottom: box.bottom, tall: tall(), showing: showing.current, rows })
				if (to >= 0) {
					e.preventDefault()
					go(to, e.timeStamp)
					return
				}
			}
			release()
		}
		// A new window height moves every project's scroll offset. If the visitor is
		// in the section, stay on the project they were on.
		const onResize = () => {
			const el = track.current
			if (isPinned.current && inside.current && el && showing.current >= 0 && !jumping.current) {
				instant(window.scrollY + el.getBoundingClientRect().top + showing.current * tall() * STEP)
			} else if (isPinned.current && after.current !== null && root.current) {
				// Past the projects: the track's height changed, so hold the section's end still.
				instant(window.scrollY + root.current.getBoundingClientRect().bottom - after.current)
			}
			onScroll()
		}
		read()
		window.addEventListener('scroll', onScroll, { passive: true })
		const framed = sticky.current
		framed?.addEventListener('focusin', onFocus)
		window.addEventListener('resize', onResize)
		window.addEventListener('wheel', release, { passive: true })
		window.addEventListener('touchstart', release, { passive: true })
		window.addEventListener('keydown', onKey)
		return () => {
			window.removeEventListener('scroll', onScroll)
			framed?.removeEventListener('focusin', onFocus)
			window.removeEventListener('resize', onResize)
			window.removeEventListener('wheel', release)
			window.removeEventListener('touchstart', release)
			window.removeEventListener('keydown', onKey)
			cancelAnimationFrame(jumping.current)
			jumping.current = 0
			cancelAnimationFrame(frame)
			clearTimeout(noting)
			inside.current = false
			goTo.current = () => {}
		}
	}, [pinned, rows, follow])

	// Once the project that had focus is showing again, give focus back to the same
	// control, or to the project itself where the new layout has no such control.
	useEffect(() => {
		const kept = keep.current
		if (!kept || kept.pinned !== pinned || (pinned && active !== kept.project)) return
		keep.current = null
		const article = panelOf(kept.project)
		const same = kept.part ? article?.querySelector<HTMLElement>(`[data-part="${kept.part}"]`) : null
		const fallback = pinned ? rowOf(kept.project) : article?.querySelector<HTMLElement>('h3')
		const target = same ?? fallback
		target?.focus({ preventScroll: true })
		// It may have ended up outside the window, or further along the row of pictures.
		if (!pinned) target?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
	}, [pinned, active])

	// A row chosen from the keyboard: once its panel is showing, focus goes to it,
	// so a screen reader announces the project and the next Tab is its first control.
	useEffect(() => {
		if (!pinned || wanted.current !== active) return
		wanted.current = -1
		const panel = panelOf(active)
		const row = rowOf(active)
		let frame = 0
		// The panel cannot take focus until it is on screen, and it waits for its
		// poster for a moment. Keep trying until it can, unless the visitor has
		// moved focus somewhere else in the meantime.
		const attempt = (left: number) => {
			const at = document.activeElement
			if (!panel || (at !== row && at !== document.body)) return
			panel.focus({ preventScroll: true })
			if (document.activeElement !== panel && left > 0) frame = requestAnimationFrame(() => attempt(left - 1))
		}
		attempt(120)
		return () => cancelAnimationFrame(frame)
	}, [pinned, active])

	const jump = (e: MouseEvent, i: number) => {
		// Ctrl-click and the like ask the browser for a new tab or window: let it.
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
		e.preventDefault()
		nameInAddress(projects[i])
		// A click with no pointer behind it came from the keyboard or assistive technology.
		const keyed = e.detail === 0
		if (keyed && i !== active) wanted.current = i
		// The click's own timestamp is on the same clock as animation frames.
		goTo.current(i, e.timeStamp)
		// Already showing: its panel can take focus now.
		if (keyed && i === active) panelOf(i)?.focus({ preventScroll: true })
	}

	const gutter = "px-(--gutter)"

	// A name tapped in the row above the plain list.
	const open = (e: MouseEvent, i: number) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
		const article = panelOf(i)
		if (!article) return
		e.preventDefault()
		nameInAddress(projects[i])
		bound.current = i
		setMarked(i)
		const arrive = () => {
			clearTimeout(late)
			hands.forEach(type => window.removeEventListener(type, arrive))
			window.removeEventListener('scrollend', arrive)
			if (bound.current === i) bound.current = -1
		}
		// Not every browser says when scrolling ends, and the visitor may take over.
		const late = window.setTimeout(arrive, 1500)
		const hands = ['wheel', 'touchstart'] as const
		hands.forEach(type => window.addEventListener(type, arrive, { passive: true }))
		window.addEventListener('scrollend', arrive)
		article.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
		// From the keyboard, or for a screen reader, go on from there.
		if (e.detail === 0) article.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
	}

	if (!pinned) {
		return (
			<div ref={root} className={`${gutter} py-16 md:py-24`}>
				{heading}
				<ProjectTabs projects={projects} active={marked} onPick={open} />
				<div className="divide-y divide-stone-800 border-b border-stone-800 [&_:is(a,button,summary)]:scroll-mt-16">
					{projects.map((p, i) => (
						<ListedProject key={p.name} project={p} index={i} open={opened.has(p.name)} onToggle={() => toggle(p.name)} view={views[p.name] ?? 0} onView={view => choose(p.name, view)} />
					))}
				</div>
			</div>
		)
	}

	// Rows share the height left under the heading, up to a comfortable size, and
	// the names scale with them, so the list fits whether it has five rows or ten.
	// `canPin` works from the same numbers.
	const sizes = {
		'--pad': `max(${rem(MIN_PAD_PX)}, calc((100svh - ${rem(CENTRE_FROM_PX)}) / 2))`,
		'--row': `min(${rem(MAX_ROW_PX)}, calc((100svh - var(--pad) - ${rem(HEADING_PX + BELOW_PX)}) / ${rows}))`,
		'--name': 'clamp(1.05rem, min(2.1vw, calc(var(--row) * 0.36)), 1.9rem)',
		'--spans': rows - 1,
	} as CSSProperties

	return (
		<div ref={root}>
		<div ref={track} data-pinned className="relative" style={{ height: `calc(100svh + ${(rows - 1) * STEP * 100}svh)` }}>
			{/* Every panel sits in the same place, so a link to a project cannot point at its
			    panel. Each project's id is on a marker at the scroll offset where it shows. */}
			{projects.map((p, i) => (
				<span key={p.name} id={projectId(p.name)} aria-hidden="true" className="absolute left-0 h-px w-px" style={{ top: `${i * STEP * 100}svh` }} />
			))}
			<div
				ref={sticky}
				className={`${gutter} sticky top-0 flex h-svh flex-col overflow-hidden pb-6 pt-[var(--pad)]`}
				style={sizes}
			>
				<div className="mb-6 shrink-0">{heading}</div>

				<div className="grid min-h-0 w-full flex-1 grid-cols-[minmax(0,4fr)_minmax(0,7fr)] items-start gap-x-8 xl:gap-x-14">
					<nav aria-label="Projects" className="relative">
						<ShuttleThreads
							active={active}
							rows={rows}
							// From the middle of the first name to the middle of the last.
							className="pointer-events-none absolute left-0 top-[calc(0.5rem+var(--name)*0.6)] h-[calc(var(--row)*var(--spans))] w-[clamp(1.75rem,3vw,2.75rem)] overflow-visible stroke-indigo-300"
						/>
						<ol ref={list}>
							{projects.map((p, i) => (
								<li key={p.name} data-project={i}>
									<h3>
										<a
											href={`#${projectId(p.name)}`}
											onClick={e => jump(e, i)}
											aria-current={i === active ? 'true' : undefined}
											className="group block h-[var(--row)] rounded-sm pl-[calc(clamp(1.75rem,3vw,2.75rem)+1rem)] pt-2 text-stone-400 transition-colors duration-200 hover:text-stone-200 focus-visible:outline-offset-0 aria-[current]:text-white motion-reduce:transition-none"
										>
											<span className="block whitespace-nowrap text-[length:var(--name)] font-medium leading-[1.2] tracking-[-0.04em]">{p.name}</span>
											{/* Always in the row, so showing it moves nothing; it only fades. */}
											<span aria-hidden={i !== active} className="mt-1 block truncate text-sm text-indigo-200 opacity-0 transition-opacity duration-200 group-aria-[current]:opacity-100 motion-reduce:transition-none">{p.caption}</span>
										</a>
									</h3>
								</li>
							))}
						</ol>
					</nav>

					<Panels box={panels} projects={projects} active={active} opened={opened} toggle={toggle} views={views} setView={pick} />
				</div>
			</div>
		</div>
		</div>
	)
}

/**
 * The projects' panels, all in the same grid cell so nothing moves when the
 * project changes; they cross-fade, and only the current one can be used.
 */
function Panels({ box, projects, active, opened, toggle, views, setView }: {
	box: RefObject<HTMLDivElement | null>
	projects: Project[]
	active: number
	opened: ReadonlySet<string>
	toggle: (name: string) => void
	views: Readonly<Record<string, number>>
	setView: (name: string, view: number) => void
}) {
	// Posters are all asked for together, when the section comes near. If one is still on
	// its way, the project before it stays up for a moment instead of an empty box.
	useCrossfade(box, active, FADE, 700)
	return (
		<div ref={box} className="isolate grid min-h-0">
			{projects.map((p, i) => (
				<article
					key={p.name}
					aria-labelledby={`${projectId(p.name)}-title`}
					data-project={i}
					// Takes focus when its row is chosen from the keyboard.
					tabIndex={-1}
					inert={i !== active}
					className="col-start-1 row-start-1 bg-stone-950 focus-visible:outline-1 focus-visible:outline-offset-8 focus-visible:outline-indigo-300/70"
				>
					<PinnedPanel project={p} current={i === active} open={opened.has(p.name)} onToggle={toggle} view={views[p.name] ?? 0} onView={setView} />
				</article>
			))}
		</div>
	)
}
