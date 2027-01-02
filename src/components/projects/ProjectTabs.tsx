"use client"

import { useCallback, useEffect, useRef, type MouseEvent } from 'react'
import type { Project } from '@/types/project'
import { projectId } from './projectId'

/** How long after the visitor's last swipe the row stays where they left it, in ms. */
const HANDS_OFF = 1500

/** How long the row takes to move by itself, at most, in ms. Its scrolling in that time isn't the visitor's. */
const GLIDE = 700

type ProjectTabsProps = {
	projects: Project[]
	/** The project being read, or -1 before the scripts run. */
	active: number
	onPick: (e: MouseEvent, i: number) => void
}

/**
 * The names above the plain list: a row that stays at the top of the window
 * while the projects go by, like the index beside them on a large window. It
 * moves itself to keep the current name in the middle, but never under the
 * visitor's finger: after a swipe it stays put until they have let go for a
 * moment and go on reading.
 */
export default function ProjectTabs({ projects, active, onPick }: ProjectTabsProps) {
	const row = useRef<HTMLUListElement | null>(null)
	/** Whether a finger or the mouse is on the row, until when it is left alone, and until when it moves by itself. */
	const hands = useRef({ down: false, until: 0, gliding: 0 })
	/** Set while the current name may be out of sight because the visitor was swiping when it changed. */
	const owed = useRef(false)
	const settled = useRef(false)

	const follow = useCallback(() => {
		const el = row.current
		const item = el?.children[active] as HTMLElement | undefined
		if (!el || !item) return
		const now = performance.now()
		owed.current = hands.current.down || now < hands.current.until
		if (owed.current) return
		const still = !settled.current || matchMedia('(prefers-reduced-motion: reduce)').matches
		settled.current = true
		hands.current.gliding = now + GLIDE
		el.scrollTo({ left: item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2, behavior: still ? 'instant' : 'smooth' })
	}, [active])

	useEffect(follow, [follow])

	useEffect(() => {
		const onPage = () => { if (owed.current) follow() }
		window.addEventListener('scroll', onPage, { passive: true })
		return () => window.removeEventListener('scroll', onPage)
	}, [follow])

	useEffect(() => {
		const el = row.current
		if (!el) return
		const now = () => performance.now()
		const down = () => { hands.current.down = true; hands.current.gliding = 0 }
		const up = () => { if (hands.current.down) { hands.current.down = false; hands.current.until = now() + HANDS_OFF } }
		// Swipes coast on after the finger has left, and a trackpad has no finger to see.
		const onScroll = () => { if (now() > hands.current.gliding) hands.current.until = now() + HANDS_OFF }
		el.addEventListener('pointerdown', down)
		el.addEventListener('touchstart', down, { passive: true })
		el.addEventListener('scroll', onScroll, { passive: true })
		const ups = ['pointerup', 'pointercancel', 'touchend', 'touchcancel'] as const
		// A browser cancels the pointer when it takes over a swipe; the touch goes on.
		const end = (e: Event) => { if (!(e.type === 'pointercancel' && 'pointerType' in e && e.pointerType === 'touch')) up() }
		ups.forEach(type => window.addEventListener(type, end, { passive: true }))
		return () => {
			el.removeEventListener('pointerdown', down)
			el.removeEventListener('touchstart', down)
			el.removeEventListener('scroll', onScroll)
			ups.forEach(type => window.removeEventListener(type, end))
		}
	}, [])

	return (
		<nav aria-label="Projects" className="sticky top-0 z-30 -mx-(--gutter) mt-4 border-b border-stone-800 bg-stone-950">
			<ul ref={row} className="flex gap-x-6 overflow-x-auto overscroll-x-contain px-(--gutter) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
				{projects.map((p, i) => (
					<li key={p.name} className="shrink-0">
						<a
							href={`#${projectId(p.name)}`}
							onClick={e => {
								// This name is where the row should go next, whatever the finger just did.
								hands.current = { down: false, until: 0, gliding: 0 }
								onPick(e, i)
							}}
							aria-current={i === active ? 'true' : undefined}
							className="block whitespace-nowrap border-b-2 border-transparent py-3 text-stone-400 transition-colors duration-200 focus-visible:-outline-offset-2 hover:text-stone-200 aria-[current]:border-indigo-300 aria-[current]:text-white motion-reduce:transition-none"
						>
							{p.name}
						</a>
					</li>
				))}
			</ul>
		</nav>
	)
}
