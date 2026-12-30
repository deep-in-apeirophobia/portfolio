"use client"

import { useMemo } from 'react'
import Threads from './Threads'
import { twist } from './geometry'

/**
 * The string-art version of a horizontal rule: a two-rail twist strung from
 * the end of a heading to the edge of the page. Lay out as a flex row with the
 * heading; this fills what's left.
 */
export default function HeadingRule({ className }: { className?: string }) {
	const threads = useMemo(() => twist(24, 1.5), [])
	return (
		<svg aria-hidden="true" preserveAspectRatio="none" className={className}>
			<g className="stroke-indigo-300/50" strokeWidth="1" fill="none">
				<Threads threads={threads} draw="view" stagger={0.02} duration={1} />
			</g>
		</svg>
	)
}
