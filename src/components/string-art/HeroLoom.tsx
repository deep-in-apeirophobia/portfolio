"use client"

import { useId, useMemo, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import Threads from './Threads'
import { cornerEnvelope } from './geometry'
import { useAttribute, usePointerLight } from './usePointerLight'

const THREADS = 30
const COUNTER_THREADS = 22

/**
 * The hero's string-art board at full reach: two corner envelopes whose pins
 * run the width of the viewport, strung in on load. The threads are stroked
 * with one point of light that follows the pointer, so the board reads as
 * thread catching light rather than lines on a grid.
 */
export default function HeroLoom() {
	const id = useId()
	const lightId = `${id}-light`
	const svgRef = useRef<SVGSVGElement | null>(null)
	const gradientRef = useRef<SVGRadialGradientElement | null>(null)
	const reduceMotion = useReducedMotion()

	const { x, y, radius } = usePointerLight(svgRef, [0.78, 0.28], !reduceMotion, [0.92, 0.06])
	useAttribute(gradientRef, 'cx', x)
	useAttribute(gradientRef, 'cy', y)
	useAttribute(gradientRef, 'r', radius)

	const desktop = useMemo(() => [
		...cornerEnvelope('tr', THREADS, 0.8, 1.3),
		...cornerEnvelope('bl', COUNTER_THREADS, 0.62, 0.95),
	], [])
	const mobile = useMemo(() => [
		...cornerEnvelope('tr', 22, 1.15, 0.72),
		...cornerEnvelope('bl', 18, 0.9, 0.42),
	], [])

	return (
		<svg
			ref={svgRef}
			aria-hidden="true"
			className="absolute inset-0 h-full w-full overflow-hidden"
		>
			<defs>
				<radialGradient ref={gradientRef} id={lightId} gradientUnits="userSpaceOnUse" cx="1100" cy="250" r="800">
					<stop offset="0" stopColor="#f472b6" stopOpacity="0.95" />
					<stop offset="0.45" stopColor="#818cf8" stopOpacity="0.6" />
					<stop offset="1" stopColor="#a3a3a3" stopOpacity="0.18" />
				</radialGradient>
			</defs>
			<g stroke={`url(#${lightId})`} strokeWidth="1" fill="none">
				<Threads threads={desktop} draw="load" stagger={0.014} className="hidden md:block" />
				<Threads threads={mobile} draw="load" stagger={0.02} className="md:hidden" />
			</g>
		</svg>
	)
}
