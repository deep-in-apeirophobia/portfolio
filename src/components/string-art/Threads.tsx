"use client"

import { useEffect, useRef } from 'react'
import type { Thread } from './geometry'

const round = (v: number) => Math.round(v * 1000) / 1000

type ThreadsProps = {
	threads: Thread[],
	/** 'percent' maps the unit square onto the SVG's own box; a number uses viewBox units */
	unit?: 'percent' | number,
	/** How the threads come in: on page load, when scrolled into view, or already strung */
	draw?: 'load' | 'view' | 'none',
	/** Seconds between one thread and the next */
	stagger?: number,
	/** Seconds one thread takes */
	duration?: number,
	className?: string,
}

/**
 * Renders threads as SVG lines and strings them in one at a time, the way a
 * board gets strung. Stroke paint comes from the parent <g> or <svg>.
 *
 * The stringing is CSS (`data-strung` in globals.css), so on load it starts
 * with the first paint instead of waiting for scripts. Threads that string on
 * view are complete in the HTML and only taken down once the page's scripts
 * run and find them off screen, so they are never missing.
 */
export default function Threads({ threads, unit = 'percent', draw = 'none', stagger = 0.018, duration = 1.1, className }: ThreadsProps) {
	const group = useRef<SVGGElement>(null)
	// Rounded so the server and the browser serialise the same attribute strings
	const px = (v: number) => unit === 'percent' ? `${round(v * 100)}%` : round(v * unit)
	const perSide = threads.length / 4

	useEffect(() => {
		const el = group.current
		if (draw !== 'view' || !el?.ownerSVGElement) return
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry.isIntersecting) {
				el.dataset.strung = 'waiting'
				return
			}
			if (el.dataset.strung) el.dataset.strung = 'drawing'
			observer.disconnect()
		}, { rootMargin: '0px 0px -10% 0px' })
		observer.observe(el.ownerSVGElement)
		return () => observer.disconnect()
	}, [draw])

	return (
		<g ref={group} className={className} data-strung={draw === 'load' ? 'load' : undefined}>
			{threads.map((t, i) => (
				<line
					key={i}
					x1={px(t.x1)} y1={px(t.y1)} x2={px(t.x2)} y2={px(t.y2)}
					pathLength={1}
					vectorEffect="non-scaling-stroke"
					style={draw === 'none' ? undefined : { animationDelay: `${round((i % perSide) * stagger)}s`, animationDuration: `${duration}s` }}
				/>
			))}
		</g>
	)
}
