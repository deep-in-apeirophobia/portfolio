"use client"

import { useEffect } from "react"

/** What a visitor can be reading: the smallest pieces of the page that survive a change of layout. */
const PIECES = "main :is(h1, h2, h3, p, li, figure, summary, time), footer :is(p, li)"

/** Where the visitor last was at each address with a #part, for this visit. */
const left = new Map<string, number>()

/** How long to hold the page where the visitor left it, in ms: until it has arrived and settled into its layout. */
const HOLD = 1200

/**
 * Keeps the visitor's place when they go Back to an address with a #part. Next
 * takes them to that part of the page instead of to where they were.
 */
function useBack() {
	useEffect(() => {
		let holding = 0
		let noting = 0
		const note = () => { if (location.hash && !holding) left.set(location.href, window.scrollY) }
		const onScroll = () => {
			clearTimeout(noting)
			noting = window.setTimeout(note, 120)
		}
		const release = () => {
			cancelAnimationFrame(holding)
			holding = 0
		}
		const onBack = () => {
			release()
			clearTimeout(noting)
			const y = location.hash ? left.get(location.href) : undefined
			if (y === undefined) return
			const began = performance.now()
			const hold = (now: number) => {
				if (now - began > HOLD) return release()
				if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" })
				holding = requestAnimationFrame(hold)
			}
			holding = requestAnimationFrame(hold)
		}
		// The visitor takes over at once.
		const hands = ["wheel", "touchstart", "keydown", "pointerdown"] as const
		window.addEventListener("scroll", onScroll, { passive: true })
		window.addEventListener("popstate", onBack)
		hands.forEach((hand) => window.addEventListener(hand, release, { passive: true }))
		return () => {
			release()
			clearTimeout(noting)
			window.removeEventListener("scroll", onScroll)
			window.removeEventListener("popstate", onBack)
			hands.forEach((hand) => window.removeEventListener(hand, release))
		}
	}, [])
}

/**
 * Keeps the visitor's place when a phone or tablet is turned. The page
 * reflows to the new width, and the browser only keeps the distance from the
 * top, which can leave something else on the screen. This notes the piece of
 * text or picture nearest the middle whenever scrolling stops and puts it
 * back in the middle after the turn.
 *
 * The pinned project index keeps its own place (ProjectIndex.tsx), and when a
 * turn switches between it and the plain list the piece is gone, so both are
 * left alone here.
 */
export default function KeepPlace() {
	useBack()
	useEffect(() => {
		let piece: Element | null = null
		let width = window.innerWidth
		let timer = 0
		let frame = 0

		const note = () => {
			const middle = window.innerHeight / 2
			let nearest = Infinity
			piece = null
			if (window.scrollY < 8) return
			for (const el of document.querySelectorAll(PIECES)) {
				if (el.closest("[inert]")) continue
				const { top, bottom, height } = el.getBoundingClientRect()
				if (!height || bottom < 0 || top > window.innerHeight) continue
				const away = Math.abs((top + bottom) / 2 - middle)
				if (away < nearest) [nearest, piece] = [away, el]
			}
		}
		const later = () => {
			clearTimeout(timer)
			timer = window.setTimeout(note, 120)
		}
		const onResize = () => {
			if (window.innerWidth === width) return
			width = window.innerWidth
			clearTimeout(timer)
			// After the project index has had its say, and after the new layout.
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(() => {
				if (piece?.isConnected && !piece.closest("[data-pinned]")) {
					const { top, bottom } = piece.getBoundingClientRect()
					// The project list has already put the project back where it was. That is enough if the piece still shows.
					const shows = top >= 0 && bottom <= window.innerHeight
					if (!shows || !piece.closest("[data-project]")) window.scrollBy({ top: (top + bottom) / 2 - window.innerHeight / 2, behavior: "instant" })
				}
				later()
			})
		}
		later()
		window.addEventListener("scroll", later, { passive: true })
		window.addEventListener("resize", onResize)
		return () => {
			clearTimeout(timer)
			cancelAnimationFrame(frame)
			window.removeEventListener("scroll", later)
			window.removeEventListener("resize", onResize)
		}
	}, [])
	return null
}
