"use client"

import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { twMerge } from "tailwind-merge";
import type { PostPreview } from "@/lib/blog/latest";

type PostCarouselProps = {
	posts: (PostPreview & { date: string })[],
	allHref: string,
}

// The page's gutters. The row scrolls edge to edge, so it carries them as its own padding.
const GUTTER = "px-8 md:px-20 2xl:px-[150px]"
const SCROLL_GUTTER = "scroll-px-8 md:scroll-px-20 2xl:scroll-px-[150px]"

/**
 * Posts in a row that scrolls natively (swipe, trackpad, or tabbing through
 * the links). The arrows are a mouse shortcut and only show while the row
 * overflows.
 */
export default function PostCarousel({ posts, allHref }: PostCarouselProps) {
	const track = useRef<HTMLUListElement>(null)
	const [{ atStart, atEnd }, setEdges] = useState({ atStart: true, atEnd: true })

	useEffect(() => {
		const el = track.current
		if (!el) return
		const measure = () => {
			// 2px of slack: zoomed browsers report fractional scroll positions
			const atStart = el.scrollLeft <= 2
			const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
			setEdges(prev => prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd })
		}
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(el)
		el.addEventListener('scroll', measure, { passive: true })
		return () => {
			observer.disconnect()
			el.removeEventListener('scroll', measure)
		}
	}, [posts.length])

	const step = (direction: 1 | -1) => {
		const el = track.current
		if (!el) return
		const stops = snapPositions(el)
		const left = direction === 1
			? stops.find(stop => stop > el.scrollLeft + 2)
			: stops.findLast(stop => stop < el.scrollLeft - 2)
		if (left !== undefined) el.scrollTo({ left })
	}

	// Browsers stop scrolling once any part of a focused link shows, which can leave most of the post off screen.
	const revealFocused = (event: FocusEvent<HTMLAnchorElement>) => {
		const el = track.current
		const link = event.currentTarget
		if (!el || !link.matches(':focus-visible')) return
		const view = el.getBoundingClientRect()
		const box = link.getBoundingClientRect()
		if (box.left < view.left || box.right > view.right) link.scrollIntoView({ block: 'nearest', inline: 'start' })
	}

	const single = posts.length === 1

	return (
		<section aria-labelledby="latest-posts-title" className="py-16 [font-family:var(--font-space-grotesk)]">
			<div className={twMerge("flex min-h-11 items-center gap-x-6", GUTTER)}>
				<h2 id="latest-posts-title" className="text-xl text-stone-300">From the blog</h2>
				<Link
					href={allHref}
					className="rounded-sm py-2.5 text-sm text-stone-400 underline decoration-stone-600 underline-offset-4 transition-colors hover:text-stone-100 hover:decoration-stone-300"
				>
					All posts
				</Link>
				{!(atStart && atEnd) && (
					<div className="ml-auto hidden gap-1 sm:flex">
						<ArrowButton label="Previous posts" disabled={atStart} onClick={() => step(-1)} path="M12.5 4.5 7 10l5.5 5.5" />
						<ArrowButton label="More posts" disabled={atEnd} onClick={() => step(1)} path="M7.5 4.5 13 10l-5.5 5.5" />
					</div>
				)}
			</div>

			<ul
				ref={track}
				className={twMerge(
					"mt-4 flex snap-x snap-mandatory gap-6 overflow-x-auto py-1 [scrollbar-width:none] motion-safe:scroll-smooth md:gap-10",
					GUTTER, SCROLL_GUTTER,
				)}
			>
				{posts.map(post => (
					<li key={post.href} className={twMerge(
						"group flex flex-col border-t border-stone-800 pt-3 transition-colors hover:border-stone-600",
						single ? "w-full max-w-2xl" : "w-[min(78%,20rem)] shrink-0 snap-start",
					)}>
						<Link href={post.href} onFocus={revealFocused} className="flex flex-1 flex-col rounded-sm py-1">
							<h3 className="line-clamp-2 text-lg leading-snug text-stone-100 wrap-anywhere transition-colors group-hover:text-indigo-200">{post.title}</h3>
							{post.summary && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-400 wrap-anywhere">{post.summary}</p>}
							<time dateTime={post.publishedAt} className="mt-auto pt-3 text-xs tabular-nums text-stone-400">{post.date}</time>
						</Link>
					</li>
				))}
			</ul>
		</section>
	)
}

/** Where the row can rest: each post against the left gutter, except the last few, which share the far end. */
function snapPositions(el: HTMLElement): number[] {
	const gutter = parseFloat(getComputedStyle(el).scrollPaddingLeft)
	const start = el.getBoundingClientRect().left - el.scrollLeft + gutter
	const max = el.scrollWidth - el.clientWidth
	return Array.from(el.children, item => Math.min(item.getBoundingClientRect().left - start, max))
}

type ArrowButtonProps = { label: string, disabled: boolean, onClick: () => void, path: string }

/** aria-disabled rather than disabled, so reaching the end doesn't drop keyboard focus. */
function ArrowButton({ label, disabled, onClick, path }: ArrowButtonProps) {
	return (
		<button
			type="button"
			aria-label={label}
			aria-disabled={disabled}
			onClick={disabled ? undefined : onClick}
			className="grid size-11 place-items-center rounded-full text-stone-400 transition-colors hover:text-stone-100 aria-disabled:cursor-default aria-disabled:text-stone-700"
		>
			<svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
				<path d={path} />
			</svg>
		</button>
	)
}
