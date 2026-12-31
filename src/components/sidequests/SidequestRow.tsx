"use client"

import Image from 'next/image'
import { useRef, type FocusEvent } from 'react'
import { useInView } from 'motion/react'
import ArrowButton from '@/components/ArrowButton'
import { useScrollRow } from '@/components/useScrollRow'
import Threads from '@/components/string-art/Threads'
import { cornerEnvelope } from '@/components/string-art/geometry'
import { EXTRAS } from '@/lib/sidequests/extras'
import type { Sidequest } from '@/lib/sidequests/select'

/** How wide a card's picture is. */
const SIZES = "(min-width: 480px) 384px, 82vw"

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
	const { atStart, atEnd, step } = useScrollRow(listRef, items.length)

	// Tabbing only scrolls the link's text into view, so bring the rest of the card along.
	const showCard = (e: FocusEvent<HTMLLIElement>) => {
		if (!e.target.matches(':focus-visible')) return
		e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'start' })
	}

	return (
		<div>
			<p id="new-tab" hidden>Opens in a new tab</p>
			<ul
				ref={listRef}
				className="relative flex snap-x snap-mandatory scroll-px-(--gutter) gap-5 overflow-x-auto px-(--gutter) py-1 [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
			>
				{items.map((item, i) => (
					<li
						key={item.url}
						onFocus={showCard}
						className="group relative flex w-[82%] max-w-96 shrink-0 snap-start flex-col overflow-hidden rounded-lg border border-stone-800 bg-stone-900/60 transition-colors hover:border-indigo-500/50 hover:bg-stone-900 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-indigo-300"
					>
						<Preview item={item} first={i === 0} />
						<div className="flex grow flex-col px-[min(1.5rem,6vw)] pb-6 pt-5">
							<h2 className="text-item text-stone-100 wrap-anywhere transition-colors group-hover:text-indigo-200">
								{/* The link covers the whole card, so the card shows its focus. */}
								<a href={item.url} target="_blank" rel="noopener noreferrer" aria-describedby="new-tab" className="outline-none after:absolute after:inset-0">
									{item.name}
								</a>
							</h2>
							<p className="mt-2 text-stone-400 wrap-anywhere">{item.description}</p>
							<p className="mt-auto pt-6 text-sm text-stone-400 wrap-anywhere">
								{EXTRAS[item.url]?.note && <span className="mb-1 block text-indigo-200">{EXTRAS[item.url]?.note}</span>}
								{new URL(item.url).hostname}<span aria-hidden="true">&nbsp;↗</span>
							</p>
						</div>
					</li>
				))}
			</ul>

			{!(atStart && atEnd) && (
				<div className="mt-6 flex gap-3 px-(--gutter)">
					<ArrowButton label="Previous sidequests" direction={-1} disabled={atStart} onClick={() => step(-1)} />
					<ArrowButton label="Next sidequests" direction={1} disabled={atEnd} onClick={() => step(1)} />
				</div>
			)}
		</div>
	)
}

/**
 * The page's own preview picture, or one kept in this repo, or else the page
 * itself at a quarter of its size. The live page can run scripts but can't be clicked or focused, open
 * windows, or navigate this one. It isn't loaded until the card scrolls into
 * view. The string figure shows until either loads, and stays when the page
 * has no picture and can't be framed.
 */
function Preview({ item, first }: { item: Sidequest, first: boolean }) {
	const picture = EXTRAS[item.url]?.picture
	// The first picture is the largest thing on the screen, so it isn't left for later.
	const loading = first ? 'eager' : 'lazy'
	const ref = useRef<HTMLDivElement | null>(null)
	const seen = useInView(ref, { once: true })
	return (
		<div ref={ref} inert aria-hidden="true" className="pointer-events-none relative aspect-[1200/630] shrink-0 overflow-hidden border-b border-stone-800">
			<svg className="absolute inset-0 h-full w-full stroke-indigo-400/45">
				<Threads threads={figureFor(item.name)} draw="view" />
			</svg>
			{item.image ? (
				// Served from the list itself, so it goes away when the project does; next/image would keep a copy.
				// eslint-disable-next-line @next/next/no-img-element
				<img
					src={`${item.image}-800.webp`}
					srcSet={`${item.image}-400.webp 400w, ${item.image}-800.webp 800w`}
					sizes={SIZES}
					alt=""
					loading={loading}
					fetchPriority={first ? 'high' : undefined}
					className="absolute inset-0 h-full w-full object-cover"
				/>
			) : picture ? (
				<Image src={picture} alt="" fill loading={loading} sizes={SIZES} className="object-cover" />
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
