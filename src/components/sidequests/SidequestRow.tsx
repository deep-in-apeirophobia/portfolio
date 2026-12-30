"use client"

import { useEffect, useRef, useState, type FocusEvent } from 'react'
import { useInView } from 'motion/react'
import Threads from '@/components/string-art/Threads'
import { cornerEnvelope } from '@/components/string-art/geometry'
import type { Sidequest } from '@/lib/sidequests/select'

/** The same project always gets the same figure. */
function figureFor(name: string) {
	const seed = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
	const reachX = 0.6 + (seed % 5) * 0.1
	return [
		...cornerEnvelope('tr', 12 + (seed % 4) * 2, reachX, 1),
		...cornerEnvelope('bl', 9 + (seed % 3) * 2, 1.15 - reachX, 0.8),
	]
}

/** A row of cards that scrolls sideways. The arrows only appear when there's something to scroll to. */
export default function SidequestRow({ items }: { items: Sidequest[] }) {
	const listRef = useRef<HTMLUListElement | null>(null)
	const [edges, setEdges] = useState({ start: true, end: true })

	useEffect(() => {
		const list = listRef.current
		if (!list) return
		const update = () => setEdges({
			start: list.scrollLeft <= 1,
			end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1,
		})
		const observer = new ResizeObserver(update)
		observer.observe(list)
		list.addEventListener('scroll', update, { passive: true })
		return () => {
			observer.disconnect()
			list.removeEventListener('scroll', update)
		}
	}, [items])

	const move = (direction: 1 | -1) => {
		const list = listRef.current
		if (!list) return
		// Where the row stops for each card. The last stops are cut short by the end of the row.
		const cards = [...list.children] as HTMLElement[]
		const stops = cards.map((card) => card.offsetLeft - cards[0].offsetLeft)
		const left = direction > 0
			? stops.find((stop) => stop > list.scrollLeft + 1)
			: stops.findLast((stop) => stop < list.scrollLeft - 1)
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		list.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' })
	}

	// Tabbing only scrolls the link's text into view, so bring the rest of the card along.
	const showCard = (e: FocusEvent<HTMLLIElement>) => {
		if (!e.target.matches(':focus-visible')) return
		e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'start' })
	}

	return (
		<div className="[font-family:var(--font-space-grotesk)]">
			<ul
				ref={listRef}
				className="relative flex snap-x snap-mandatory scroll-px-6 gap-5 overflow-x-auto px-6 py-1 [scrollbar-width:none] md:scroll-px-20 md:px-20 [&::-webkit-scrollbar]:hidden"
			>
				{items.map((item) => (
					<li
						key={item.url}
						onFocus={showCard}
						className="group relative flex w-[82%] max-w-96 shrink-0 snap-start flex-col overflow-hidden rounded-lg border border-stone-800 bg-stone-900/60 transition-colors hover:border-indigo-500/50 hover:bg-stone-900 has-focus-visible:border-indigo-300"
					>
						<Preview item={item} />
						<div className="flex grow flex-col px-6 pb-6 pt-5">
							<h2 className="text-2xl font-bold text-stone-100 transition-colors group-hover:text-indigo-200">
								{/* The link covers the whole card */}
								<a href={item.url} target="_blank" rel="noopener noreferrer" className="outline-hidden after:absolute after:inset-0">
									{item.name}
									<span className="sr-only"> (opens in a new tab)</span>
								</a>
							</h2>
							<p className="mt-2 line-clamp-4 text-stone-400">{item.description}</p>
							<p className="mt-auto truncate pt-6 font-mono text-xs text-stone-400">{new URL(item.url).hostname}</p>
						</div>
					</li>
				))}
			</ul>

			{!(edges.start && edges.end) && (
				<div className="mt-6 flex gap-3 px-6 md:px-20">
					<ArrowButton label="Previous" disabled={edges.start} onClick={() => move(-1)} path="M15 5l-7 7 7 7" />
					<ArrowButton label="Next" disabled={edges.end} onClick={() => move(1)} path="M9 5l7 7-7 7" />
				</div>
			)}
		</div>
	)
}

/**
 * The page's own preview picture, or else the page itself at a quarter of its
 * size. The live page can run scripts but can't be clicked or focused, open
 * windows, or navigate this one. It isn't loaded until the card scrolls into
 * view. The string figure shows until either loads, and stays when the page
 * has no picture and can't be framed.
 */
function Preview({ item }: { item: Sidequest }) {
	const ref = useRef<HTMLDivElement | null>(null)
	const seen = useInView(ref, { once: true })
	return (
		<div ref={ref} inert aria-hidden="true" className="pointer-events-none relative aspect-[1200/630] shrink-0 overflow-hidden border-b border-stone-800">
			<svg className="absolute inset-0 h-full w-full stroke-indigo-400/45">
				<Threads threads={figureFor(item.name)} draw="view" />
			</svg>
			{item.image ? (
				// Straight from the project, so it goes away when the project does; next/image would keep a copy.
				// eslint-disable-next-line @next/next/no-img-element
				<img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
			) : seen && item.framable && (
				<iframe
					src={item.url}
					title={item.name}
					tabIndex={-1}
					sandbox="allow-scripts allow-same-origin"
					referrerPolicy="no-referrer"
					className="absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-[0.253]"
				/>
			)}
		</div>
	)
}

/** Stays focusable at the end of the row, so keyboard focus isn't lost. */
function ArrowButton({ label, path, disabled, onClick }: { label: string, path: string, disabled: boolean, onClick: () => void }) {
	return (
		<button
			type="button"
			aria-label={label}
			aria-disabled={disabled}
			onClick={disabled ? undefined : onClick}
			className="grid size-11 place-items-center rounded-full border border-stone-700 text-stone-200 transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 aria-disabled:cursor-default aria-disabled:border-stone-800 aria-disabled:text-stone-600"
		>
			<svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2" aria-hidden="true">
				<path d={path} strokeLinecap="round" strokeLinejoin="round" />
			</svg>
		</button>
	)
}
