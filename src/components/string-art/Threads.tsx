"use client"

import { motion, useReducedMotion } from 'motion/react'
import type { Thread } from './geometry'

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const
const round = (v: number) => Math.round(v * 1000) / 1000

type ThreadsProps = {
	threads: Thread[],
	/** 'percent' maps the unit square onto the SVG's own box; a number uses viewBox units */
	unit?: 'percent' | number,
	/** How the threads come in: on page load, when scrolled into view, or already strung */
	draw?: 'load' | 'view' | 'none',
	/** Seconds between one thread and the next */
	stagger?: number,
	duration?: number,
	delay?: number,
	className?: string,
}

/**
 * Renders threads as SVG lines and strings them in one at a time, the way a
 * board gets strung. Stroke paint comes from the parent <g> or <svg>.
 */
export default function Threads({ threads, unit = 'percent', draw = 'none', stagger = 0.018, duration = 1.1, delay = 0, className }: ThreadsProps) {
	const reduceMotion = useReducedMotion()
	// Rounded so the server and the browser serialise the same attribute strings
	const px = (v: number) => unit === 'percent' ? `${round(v * 100)}%` : round(v * unit)
	const animate = draw !== 'none' && !reduceMotion

	const N = threads.length;
	const SECTION_LENGTH = N / 4;

	return (
		<g className={className}>
			{threads.map((t, i) => {
				const motionProps = !animate ? {} : {
					initial: { pathLength: 0 },
					...(draw === 'load'
						? { animate: { pathLength: 1 } }
						: { whileInView: { pathLength: 1 }, viewport: { once: true, margin: '0px 0px -10% 0px' } }),
					transition: { duration, ease: EASE_OUT_EXPO, delay: delay + (i % SECTION_LENGTH) * stagger },
				}
				return (
					<motion.line
						key={i}
						x1={px(t.x1)} y1={px(t.y1)} x2={px(t.x2)} y2={px(t.y2)}
						vectorEffect="non-scaling-stroke"
						// The server can't know the preference, so its HTML has every thread undrawn.
						// Hydration keeps those attributes; CSS overrides them.
						className="motion-reduce:[stroke-dasharray:none]"
						{...motionProps}
					/>
				)
			})}
		</g>
	)
}
