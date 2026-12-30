"use client"

import { frame } from "motion"
import { animate, useInView, useMotionValue, useReducedMotion, useSpring } from "motion/react"
import { useEffect, useId, useRef } from "react"
import { eye } from "./geometry"
import Threads from "./Threads"

const THREADS = eye(20)

/** From the pupil out: [share of the radius with the eye open, with it shut, colour, opacity] */
const IRIS: [number, number, string, number][] = [
	[0, 0, "#0c0a09", 0],
	[17, 1, "#0c0a09", 0],
	[30, 3, "#3f9fe0", 1],
	[58, 40, "#5b74e8", 0.95],
	[76, 60, "#7c4fd8", 0.75],
	[100, 100, "#3d1f86", 0],
]

/** How far the pupil can look to either side, out of 100 across */
const LOOK = 9
const spring = { damping: 20, stiffness: 50, restDelta: 0.001 }

/**
 * The strung eye at the end of each page. It looks towards the pointer while
 * it is on screen, blinks twice when it is first seen and again when the
 * pointer touches it, and is otherwise at rest. With reduced motion it holds still.
 */
export default function Eye({ className }: { className?: string }) {
	const id = `${useId()}-iris`
	const svg = useRef<SVGSVGElement>(null)
	const iris = useRef<SVGRadialGradientElement>(null)
	const still = useReducedMotion()
	const inView = useInView(svg)
	const shut = useMotionValue(0)
	const x = useSpring(useMotionValue(50), spring)
	const y = useSpring(useMotionValue(50), spring)
	const blinks = useRef(0)

	useEffect(() => {
		const el = iris.current
		if (!el) return
		const stops = Array.from(el.children)
		const undo = [
			x.on("change", v => { el.setAttribute("cx", String(v)); el.setAttribute("fx", String(v)) }),
			y.on("change", v => { el.setAttribute("cy", String(v)); el.setAttribute("fy", String(v)) }),
			shut.on("change", v => stops.forEach((stop, i) => stop.setAttribute("offset", `${IRIS[i][0] + (IRIS[i][1] - IRIS[i][0]) * v}%`))),
		]
		return () => undo.forEach(off => off())
	}, [x, y, shut])

	useEffect(() => {
		const el = svg.current
		if (!el || still || !inView) return
		const blink = () => { animate(shut, [0, 1, 0], { duration: 0.3, ease: "easeInOut" }) }
		const timers = [1200, 3600].slice(blinks.current).map(ms => window.setTimeout(() => { blinks.current++; blink() }, ms))
		const look = ({ clientX, clientY }: PointerEvent) => frame.read(() => {
			const box = el.getBoundingClientRect()
			x.set(50 + 2 * LOOK * (clientX - box.left - box.width / 2) / window.innerWidth)
			y.set(50 + 2 * LOOK * (clientY - box.top - box.height / 2) / window.innerHeight)
		})
		window.addEventListener("pointermove", look)
		el.addEventListener("pointerenter", blink)
		return () => {
			timers.forEach(clearTimeout)
			window.removeEventListener("pointermove", look)
			el.removeEventListener("pointerenter", blink)
		}
	}, [still, inView, shut, x, y])

	return (
		<svg ref={svg} viewBox="0 0 100 100" aria-hidden="true" className={className}>
			<defs>
				<radialGradient ref={iris} id={id} gradientUnits="userSpaceOnUse" cx="50" cy="50" r="42">
					{IRIS.map(([open, , colour, opacity], i) => <stop key={i} offset={`${open}%`} stopColor={colour} stopOpacity={opacity} />)}
				</radialGradient>
			</defs>
			<g fill="none" stroke="#a3a3a3" strokeOpacity="0.28"><Threads threads={THREADS} unit={100} /></g>
			<g fill="none" stroke={`url(#${id})`} strokeWidth="4" strokeOpacity="0.16"><Threads threads={THREADS} unit={100} /></g>
			<g fill="none" stroke={`url(#${id})`} strokeWidth="1.25"><Threads threads={THREADS} unit={100} /></g>
		</svg>
	)
}
