"use client"

import Link from "next/link"
import { useCallback, type ComponentProps, type MouseEvent } from "react"
import { forgetPlace } from "./projects/place"

/** How long to wait for the page to arrive and settle into its layout, in ms. */
const PATIENCE = 4000

/**
 * Moves focus to what a link pointed at, as a page load would: a project's
 * panel where the index is pinned, otherwise the heading. Without this, Tab
 * would carry on from the link that was followed, at the other end of the page.
 */
function focusSection(id: string) {
	const link = document.activeElement
	const began = performance.now()
	let found = 0
	const attempt = (now: number) => {
		const at = document.activeElement
		// The visitor has moved on in the meantime.
		if (now - began > PATIENCE || (at && at !== document.body && at !== link)) return
		const target = document.getElementById(`${id}-title`)
		// A new page may still change layout in its first frames.
		if (target && location.hash === `#${id}` && ++found > 8) {
			const panel = target.closest<HTMLElement>("article")
			for (const el of [panel, target]) {
				el?.focus({ preventScroll: true })
				if (el && document.activeElement === el) return
			}
		}
		requestAnimationFrame(attempt)
	}
	requestAnimationFrame(attempt)
}

/** A link that may point at a section of the home page. */
export default function SectionLink({ href, onClick, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
	const follow = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
		onClick?.(e)
		const id = href.split("#")[1]
		if (!id || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
		// This asks for the section, not for wherever the visitor last was in it.
		forgetPlace()
		// The address already says so, and then neither Next nor the browser moves the page.
		if (location.pathname + location.hash === href) document.getElementById(id)?.scrollIntoView()
		focusSection(id)
	}, [href, onClick])
	return <Link href={href} onClick={follow} {...props} />
}
