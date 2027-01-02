"use client"

import Link from "next/link";
import { useRef, type FocusEvent } from "react";
import type { PostPreview } from "@/lib/blog/latest";
import ArrowButton from "../ArrowButton";
import { useScrollRow } from "../useScrollRow";

type PostCarouselProps = {
	posts: (PostPreview & { date: string })[],
	allHref: string,
}

/**
 * Posts in a row that scrolls natively (swipe, trackpad, or tabbing through
 * the links). The arrows are a mouse shortcut and only show while the row
 * overflows.
 */
export default function PostCarousel({ posts, allHref }: PostCarouselProps) {
	const track = useRef<HTMLUListElement>(null)
	const { atStart, atEnd, step } = useScrollRow(track, posts.length)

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
		<section aria-labelledby="latest-posts-title" className="pb-8 pt-4">
			<div className="flex min-h-11 items-center gap-x-6 px-(--gutter)">
				<h2 id="latest-posts-title" className="text-lead text-stone-300">From the blog</h2>
				<Link
					href={allHref}
					className="rounded-sm py-2.5 text-sm text-stone-400 underline decoration-stone-600 underline-offset-4 transition-colors hover:text-stone-100 hover:decoration-stone-300"
				>
					All posts
				</Link>
				{!(atStart && atEnd) && (
					<div className="ml-auto hidden gap-2 sm:flex">
						<ArrowButton label="Previous posts" direction={-1} disabled={atStart} onClick={() => step(-1)} />
						<ArrowButton label="More posts" direction={1} disabled={atEnd} onClick={() => step(1)} />
					</div>
				)}
			</div>

			<ul
				ref={track}
				className="mt-4 flex snap-x snap-mandatory scroll-px-(--gutter) gap-6 overflow-x-auto px-(--gutter) py-1 [scrollbar-width:none] motion-safe:scroll-smooth md:gap-10"
			>
				{posts.map(post => (
					<li key={post.href} className={`group flex flex-col border-t border-stone-800 pt-3 transition-colors hover:border-stone-600 ${single ? "w-full max-w-2xl" : "w-[min(78%,20rem)] shrink-0 snap-start"}`}>
						<Link href={post.href} onFocus={revealFocused} className="flex flex-1 flex-col rounded-sm py-1 focus-visible:outline-offset-2">
							<h3 className="line-clamp-2 text-lg leading-snug text-stone-100 wrap-anywhere transition-colors group-hover:text-indigo-200">{post.title}</h3>
							{post.summary && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-400 wrap-anywhere">{post.summary}</p>}
							<time dateTime={post.publishedAt} className="mt-auto pt-3 text-sm tabular-nums text-stone-400">{post.date}</time>
						</Link>
					</li>
				))}
			</ul>
		</section>
	)
}
