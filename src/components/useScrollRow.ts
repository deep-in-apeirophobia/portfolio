"use client"

import { useEffect, useState, type RefObject } from "react"

/** Slack for zoomed browsers, which report fractional scroll positions, in px. */
const SLACK = 2

/**
 * The arrows of a row that scrolls sideways: whether it is at either end, and
 * a way to move one item. `count` is the number of items.
 */
export function useScrollRow(row: RefObject<HTMLElement | null>, count: number) {
	const [{ atStart, atEnd }, setEdges] = useState({ atStart: true, atEnd: true })

	useEffect(() => {
		const el = row.current
		if (!el) return
		const measure = () => {
			const atStart = el.scrollLeft <= SLACK
			const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - SLACK
			setEdges(was => was.atStart === atStart && was.atEnd === atEnd ? was : { atStart, atEnd })
		}
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(el)
		el.addEventListener("scroll", measure, { passive: true })
		return () => {
			observer.disconnect()
			el.removeEventListener("scroll", measure)
		}
	}, [row, count])

	const step = (direction: 1 | -1) => {
		const el = row.current
		if (!el) return
		const stops = restingPlaces(el)
		const left = direction === 1
			? stops.find(stop => stop > el.scrollLeft + SLACK)
			: stops.findLast(stop => stop < el.scrollLeft - SLACK)
		if (left !== undefined) el.scrollTo({ left })
	}

	return { atStart, atEnd, step }
}

/** Where the row can rest: each item against the left margin, except the last few, which share the far end. */
function restingPlaces(el: HTMLElement): number[] {
	const margin = parseFloat(getComputedStyle(el).scrollPaddingLeft)
	const start = el.getBoundingClientRect().left - el.scrollLeft + margin
	const max = el.scrollWidth - el.clientWidth
	return Array.from(el.children, item => Math.min(item.getBoundingClientRect().left - start, max))
}
