"use client"

import { useMemo } from 'react'
import Threads from './Threads'
import { cardioid, cornerEnvelope, eye, twist, type Thread } from './geometry'

export type FigureKind = 'eye' | 'parabola' | 'cardioid' | 'twist'

function build(kind: FigureKind): Thread[] {
	switch (kind) {
		case 'eye': return eye(12)
		case 'parabola': return [...cornerEnvelope('tr', 9, 1, 1), ...cornerEnvelope('bl', 9, 1, 1)]
		case 'cardioid': return cardioid(44, 2, 0.48)
		case 'twist': return twist(14, 1.5)
	}
}

/**
 * A small strung figure in one stroke, for marking a row the way an icon
 * would, but in the site's own vocabulary. Strings itself when scrolled into
 * view.
 *
 * No viewBox: the threads are non-scaling strokes, and scaling the drawing
 * would throw off the dash lengths that animate them.
 */
export default function Figure({ kind, className }: { kind: FigureKind, className?: string }) {
	const threads = useMemo(() => build(kind), [kind])
	return (
		<svg aria-hidden="true" className={`overflow-visible ${className ?? ''}`}>
			<g stroke="currentColor" strokeWidth="1" fill="none">
				<Threads threads={threads} draw="view" stagger={0.025} duration={0.9} />
			</g>
		</svg>
	)
}
