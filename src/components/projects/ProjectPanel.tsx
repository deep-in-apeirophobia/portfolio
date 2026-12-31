"use client"

import Image from 'next/image'
import { memo, useId, useLayoutEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import type { Project, ProjectImage } from '@/types/project'
import ExternalLink from '@/components/ExternalLink'
import { projectId } from './projectId'
import { useCrossfade } from './useCrossfade'

/**
 * The poster's box in the pinned layout: as wide as its column, but no taller
 * than the window less the space above the heading (`--pad`, set by the
 * frame), the heading row (6.5rem) and room for the text and controls under
 * the poster and the frame's bottom padding (14.5rem).
 */
const POSTER_BOX = "aspect-video w-full max-w-[calc((100svh-var(--pad)-21rem)*16/9)]"

/**
 * One `sizes` for a project's pictures in both layouts. The server sends the
 * plain list and a big window then swaps to the pinned layout; with the same
 * `sizes` the browser asks for each picture once. The pinned poster is about
 * 55% of the window wide and never more than 1105px.
 */
const SIZES = "(min-width: 2000px) 1105px, (min-width: 900px) 55vw, (min-width: 768px) 45vw, 100vw"

/** For the row of pictures in the plain list. Windows that may become pinned ask for the same size as there. */
const STRIP_SIZES = "(min-width: 2000px) 1105px, (min-width: 900px) 55vw, (min-width: 768px) 40vw, (min-width: 640px) 44vw, 82vw"

const focus = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300"

function linkLabel(link: string) {
	try {
		const url = new URL(link)
		return url.hostname === 'github.com' ? 'Source on GitHub' : url.hostname
	} catch {
		return 'Website'
	}
}

/**
 * Posters are drawn at 16:9 on the page's own background, so they sit in a
 * 16:9 box with nothing behind them. An image of another shape (one older
 * screenshot is 4:3) is shown whole, against the left edge where the text
 * under it starts, with the page showing in the space left over.
 */
function Poster({ image, sizes, className = '', onShape }: { image: ProjectImage, sizes: string, className?: string, onShape?: (ratio: number) => void }) {
	return (
		<Image
			src={image.src}
			alt={image.alt}
			fill
			sizes={sizes}
			onLoad={onShape && (e => onShape(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight))}
			className={`object-contain object-left ${className}`}
		/>
	)
}

function Facts({ project: p, className = '' }: { project: Project, className?: string }) {
	if (!p.highlight && !p.role) return null
	return (
		<p className={`flex flex-wrap gap-x-3 gap-y-0.5 text-sm ${className}`}>
			{p.highlight && <span className="font-medium text-indigo-300">{p.highlight}</span>}
			{p.role && <span className="text-stone-400">{p.years ? `${p.role}, ${p.years}` : p.role}</span>}
		</p>
	)
}

function Body({ project: p }: { project: Project }) {
	return (
		<div className="max-w-prose space-y-2 text-sm leading-relaxed text-stone-300 text-pretty xl:text-base">
			<p>{p.description}</p>
			<p className="text-sm leading-6 text-indigo-200"><span className="sr-only">Built with </span>{p.stack.join(' · ')}</p>
		</div>
	)
}

function Visit({ project: p }: { project: Project }) {
	if (!p.link) return p.linkNote ? <span className="inline-block text-sm text-stone-400 pointer-coarse:py-2.5">{p.linkNote}</span> : null
	return (
		<ExternalLink data-part="link" href={p.link} className={`inline-block pointer-coarse:py-2.5 text-sm text-stone-300 underline decoration-stone-600 underline-offset-4 hover:text-white ${focus}`}>
			{linkLabel(p.link)}
		</ExternalLink>
	)
}

/**
 * One project in the pinned layout: its poster, a line of facts, the summary,
 * and two things that change what the poster area shows without moving
 * anything else.
 *
 * - A project with a gallery gets a row of view buttons. The pictures are
 *   stacked in the same box and cross-fade.
 * - "Details & stack" fades the write-up in over the lower part of the
 *   poster, on a solid panel (some pictures have text of their own, which
 *   must not read through it), and fades it out again. The poster stays where
 *   it is underneath.
 *
 * Whether the write-up is open and which picture is chosen are kept by the
 * parent, so they survive a switch between this layout and the plain list.
 */
export const PinnedPanel = memo(function PinnedPanel({ project: p, current, open, onToggle, view, onView }: { project: Project, current: boolean, open: boolean, onToggle: (name: string) => void, view: number, onView: (name: string, view: number) => void }) {
	const pictures = useRef<HTMLDivElement>(null)
	const detailsId = useId()
	// A gallery picture is only asked for when its project is first shown, so it
	// can take a while; the picture before it stays until it is there.
	useCrossfade(pictures, view, 200, 6000)
	// The gallery's pictures are not asked for until the project is first shown (or
	// one of them is already chosen). After that they stay, ready to fade between.
	const [stocked, setStocked] = useState(current || view > 0)
	if (!stocked && (current || view > 0)) setStocked(true)
	const views = [{ ...p.poster, label: 'Overview' }, ...(p.gallery ?? [])]
	// Width over height of each picture once loaded. One older picture is 4:3 and
	// fills only part of the 16:9 box; the write-up is drawn over the picture, not the box.
	const [shapes, setShapes] = useState<Readonly<Record<number, number>>>({})
	const covered = Math.min(1, (shapes[view] ?? 16 / 9) / (16 / 9))

	return (
		<div className="relative">
			<div className={`relative ${POSTER_BOX}`}>
				<div ref={pictures} className="absolute inset-0 isolate">
					{views.map((image, i) => (i === 0 || stocked) && (
						<Poster
							key={image.src.src}
							image={i === view ? image : { ...image, alt: '' }}
							sizes={SIZES}
							onShape={ratio => setShapes(was => was[i] === ratio ? was : { ...was, [i]: ratio })}
							// Until the cross-fade takes over, only the first picture shows.
							className={i === 0 ? '' : 'invisible'}
						/>
					))}
				</div>
			</div>

			<div className="mt-4 space-y-2">
				{/* Not a heading: every project's heading is its row in the index, where all of them can be found. */}
				<p id={`${projectId(p.name)}-title`} className="sr-only">{p.name}</p>
				<Facts project={p} />
				<p className="max-w-prose text-base leading-6 text-stone-300 text-pretty xl:text-lg xl:leading-relaxed">{p.summary}</p>
				{views.length > 1 && (
					<div role="group" aria-label={`${p.name} pictures`} className="flex flex-wrap gap-x-1 gap-y-1 pt-1">
						{views.map((image, i) => (
							<button
								key={image.src.src}
								type="button"
								aria-pressed={i === view}
								onClick={() => onView(p.name, i)}
								data-part={`view-${i}`}
								className={`cursor-pointer rounded-full border border-stone-800 px-3 py-1 pointer-coarse:py-2.5 text-xs text-stone-400 transition-colors duration-200 hover:text-white aria-pressed:border-indigo-300/60 aria-pressed:text-white forced-colors:aria-pressed:border-4 motion-reduce:transition-none focus-visible:outline-offset-2`}
							>
								{image.label}
							</button>
						))}
					</div>
				)}
				<p className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
					<button
						type="button"
						aria-expanded={open}
						aria-controls={detailsId}
						onClick={() => onToggle(p.name)}
						data-part="details"
						className={`group cursor-pointer py-1 pointer-coarse:py-2.5 text-sm text-indigo-300 hover:underline ${focus}`}
					>
						<span aria-hidden="true" className="mr-2 inline-block transition-transform duration-200 group-aria-expanded:rotate-45 motion-reduce:transition-none">+</span>
						Details &amp; stack<span className="sr-only"> for {p.name}</span>
					</button>
					<Visit project={p} />
				</p>
			</div>

			{/* Drawn over the poster, but after its button in the page, so reading on from
			    the button reaches the write-up. */}
			<div
				id={detailsId}
				inert={!open}
				className={`absolute left-0 top-0 z-20 flex items-end overflow-hidden transition-[opacity,visibility] duration-200 ease-out motion-reduce:transition-none ${POSTER_BOX} ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
			>
				<div style={{ width: `${covered * 100}%` }} className={`max-h-full overflow-auto bg-stone-950 p-4 transition-transform duration-200 ease-out motion-reduce:transition-none xl:p-5 ${open ? '' : 'translate-y-3'}`}>
					<Body project={p} />
				</div>
			</div>
		</div>
	)
})

/** How long the write-up takes to open or close in the plain list, in ms. */
const UNFOLD = 280

/**
 * The write-up in the plain list: a native disclosure, so it works before the
 * page's scripts load and without them. With scripts, opening and closing
 * grow and shrink the space it takes instead of making the rest of the page
 * jump, and a change of mind half-way turns round from where it is.
 */
function Disclosure({ open, onToggle, label, children }: { open: boolean, onToggle: () => void, label: ReactNode, children: ReactNode }) {
	const details = useRef<HTMLDetailsElement>(null)
	const body = useRef<HTMLDivElement>(null)
	const moving = useRef<Animation | null>(null)
	const ready = useRef(false)

	useLayoutEffect(() => {
		const el = details.current, inner = body.current
		if (!el || !inner) return
		// The mark beside the label follows what was asked for, not the element's
		// own state, which lags behind while it closes.
		el.dataset.want = open ? 'open' : 'closed'
		const first = !ready.current
		ready.current = true
		if (el.open === open && !moving.current) return
		if (first || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			moving.current?.cancel()
			moving.current = null
			el.open = open
			return
		}
		const from = el.open ? inner.getBoundingClientRect().height : 0
		moving.current?.cancel()
		el.open = true
		const full = inner.scrollHeight
		const run = inner.animate(
			{ height: [`${from}px`, `${open ? full : 0}px`], opacity: [full ? from / full : 0, open ? 1 : 0] },
			{ duration: UNFOLD, easing: 'ease-in-out' },
		)
		moving.current = run
		run.onfinish = () => {
			if (moving.current !== run) return
			moving.current = null
			el.open = open
		}
	}, [open])

	return (
		<details
			ref={details}
			className="group/more"
			// Opened some other way, such as before the scripts loaded or by the browser's find-in-page.
			onToggle={e => { if (!moving.current && e.currentTarget.open !== open) onToggle() }}
		>
			<summary
				data-part="details"
				onClick={e => { e.preventDefault(); onToggle() }}
				className={`w-fit cursor-pointer list-none py-1 pointer-coarse:py-2.5 text-sm text-indigo-300 hover:underline [&::-webkit-details-marker]:hidden ${focus}`}
			>
				<span aria-hidden="true" className="mr-2 inline-block transition-transform duration-200 group-open/more:rotate-45 group-data-[want=closed]/more:rotate-0! group-data-[want=open]/more:rotate-45 motion-reduce:transition-none">+</span>
				{label}
			</summary>
			<div ref={body} className="overflow-hidden"><div className="pt-2">{children}</div></div>
		</details>
	)
}

/**
 * One project in the plain list, used on phones, small windows and without
 * JavaScript. Everything is in the page: the write-up is a native disclosure
 * and a gallery is a row of pictures that scrolls sideways.
 */
export function ListedProject({ project: p, index, open, onToggle, view, onView }: { project: Project, index: number, open: boolean, onToggle: () => void, view: number, onView: (view: number) => void }) {
	const strip = useRef<HTMLUListElement>(null)
	/** The picture the strip itself last reported, so that report does not move the strip again. */
	const told = useRef(-1)
	const settle = useRef(0)
	/** When the strip was last moved from here, so the scrolling that causes is not taken for the visitor's. */
	const moved = useRef(0)
	// Start the strip on the picture that was chosen in the pinned layout.
	useLayoutEffect(() => {
		const el = strip.current
		const chosen = el?.children[view - 1] as HTMLElement | undefined
		if (!el || !chosen || told.current === view) return
		moved.current = performance.now()
		// In the middle, where the strip's snapping will leave it.
		el.scrollLeft = chosen.offsetLeft - el.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2
	}, [view])
	useLayoutEffect(() => () => clearTimeout(settle.current), [])
	// A new window size reflows the strip and it snaps somewhere else. That is not
	// the visitor choosing a picture: put the chosen one back and ignore the scrolling.
	useLayoutEffect(() => {
		const again = () => {
			const el = strip.current
			moved.current = performance.now()
			clearTimeout(settle.current)
			const chosen = el?.children[Math.max(0, view - 1)] as HTMLElement | undefined
			if (el && chosen && view > 0) el.scrollLeft = chosen.offsetLeft - el.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2
		}
		window.addEventListener('resize', again)
		return () => window.removeEventListener('resize', again)
	}, [view])

	// When the visitor scrolls the strip, the picture nearest its middle becomes
	// the chosen one, so the pinned layout opens on it too.
	const onStrip = (e: UIEvent) => {
		if (e.timeStamp - moved.current < 500) return
		clearTimeout(settle.current)
		settle.current = window.setTimeout(() => {
			const el = strip.current
			if (!el) return
			const middle = el.getBoundingClientRect().left + el.clientWidth / 2
			let nearest = 0
			Array.from(el.children).forEach((item, i) => {
				const box = item.getBoundingClientRect()
				const best = el.children[nearest].getBoundingClientRect()
				if (Math.abs(box.left + box.width / 2 - middle) < Math.abs(best.left + best.width / 2 - middle)) nearest = i
			})
			// Back at the very start is the strip's resting place, not a choice of the first picture.
			// At the far end the last picture cannot reach the middle, but it is the one arrived at.
			const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 8
			const next = el.scrollLeft < 8 ? Math.min(view, 1) : atEnd ? el.children.length : nearest + 1
			told.current = next
			if (next !== view) onView(next)
		}, 160)
	}

	return (
		<article id={projectId(p.name)} data-project={index} aria-labelledby={`${projectId(p.name)}-title`} className="scroll-mt-6 py-8 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start md:gap-x-10">
			{/* Two pictures, each with its own description. The hidden one is lazy, so it is never downloaded.
			    From 900px the index may be pinned, which shows the wide one. */}
			<div className="relative aspect-5/4 w-full min-[900px]:hidden">
				<Poster image={p.phonePoster} sizes="(min-width: 768px) 45vw, 100vw" />
			</div>
			<div className="relative aspect-video w-full max-[900px]:hidden">
				<Poster image={p.poster} sizes={SIZES} />
			</div>
			<div className="mt-4 space-y-2 md:mt-0">
				<h3 id={`${projectId(p.name)}-title`} tabIndex={-1} className="text-item outline-none">{p.name}</h3>
				<Facts project={p} />
				<p className="max-w-prose text-stone-300 text-pretty">{p.summary}</p>
				<Disclosure open={open} onToggle={onToggle} label={<>Details &amp; stack<span className="sr-only"> for {p.name}</span></>}>
					<Body project={p} />
				</Disclosure>
				<Visit project={p} />
			</div>
			{p.gallery && (
				<ul ref={strip} onScroll={onStrip} aria-label={`${p.name} pictures`} className="-mx-(--gutter) mt-5 flex snap-x snap-mandatory scroll-px-(--gutter) gap-4 overflow-x-auto px-(--gutter) pb-2 md:col-span-2 md:mx-0 md:px-0">
					{p.gallery.map((image, i) => (
						<li key={image.src.src} className="w-[82%] shrink-0 snap-center sm:w-[44%] md:w-[40%] lg:w-[28%]">
							<figure>
								{/* The screens are small here, so the picture opens at its full size, to zoom into. */}
								<a data-part={`view-${i + 1}`} href={image.src.src} target="_blank" className={`relative block aspect-video w-full ${focus}`}>
									<Poster image={image} sizes={STRIP_SIZES} />
									<span className="sr-only"> (opens the full picture in a new tab)</span>
								</a>
								<figcaption className="mt-2 text-sm text-stone-400">{image.label}<span aria-hidden="true">&nbsp;↗</span></figcaption>
							</figure>
						</li>
					))}
				</ul>
			)}
		</article>
	)
}
