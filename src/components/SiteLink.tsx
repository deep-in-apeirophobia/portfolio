"use client"

import Link from "next/link"
import { useCallback, type ComponentProps, type MouseEvent } from "react"
import { forgetPlace } from "./projects/place"

/** How long to wait for the page to arrive and settle into its layout, in ms. */
const PATIENCE = 10_000

/** What takes focus for a section: a project's panel where the index is pinned, otherwise the heading. */
function sectionTargets(id: string) {
	const title = document.getElementById(`${id}-title`)
	return title ? [title.closest<HTMLElement>("article"), title] : []
}

/**
 * Moves focus to what a link pointed at, as a page load would. Without this,
 * Tab would carry on from the link that was followed, which the header and
 * the footer keep from page to page, and skip everything in between.
 */
function focusDestination({ pathname, hash }: URL) {
	const link = document.activeElement
	const began = performance.now()
	let found = 0
	const attempt = (now: number) => {
		const at = document.activeElement
		// The visitor has moved on in the meantime.
		if (now - began > PATIENCE || (at && at !== document.body && at !== link)) return
		if (location.pathname === pathname && location.hash === hash) {
			const targets = hash ? sectionTargets(hash.slice(1)) : [document.getElementById("content")]
			// A new page may still change layout in its first frames.
			if (targets.length && ++found > 8) {
				for (const el of targets) {
					el?.focus({ preventScroll: true })
					if (el && document.activeElement === el) return
				}
			}
		}
		requestAnimationFrame(attempt)
	}
	requestAnimationFrame(attempt)
}

/** A link to a page of this site or a section of the home page, for the parts that stay from page to page. */
export default function SiteLink({ href, onClick, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
	const follow = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
		onClick?.(e)
		if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
		const to = new URL(href, location.href)
		// This asks for the section, not for wherever the visitor last was in it.
		if (to.hash) forgetPlace()
		// Already on that page, neither Next nor the browser moves it if the address stays the same,
		// or if only its #part goes away.
		if (to.pathname === location.pathname) {
			if (!to.hash) window.scrollTo({ top: 0 })
			else if (to.hash === location.hash) document.getElementById(to.hash.slice(1))?.scrollIntoView()
		}
		focusDestination(to)
	}, [href, onClick])
	return <Link href={href} onClick={follow} {...props} />
}
