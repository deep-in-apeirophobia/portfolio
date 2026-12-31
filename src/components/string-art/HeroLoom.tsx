"use client"

import { cancelFrame, frame } from 'motion'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion, type MotionValue } from 'motion/react'
import Threads from './Threads'
import { cornerEnvelope } from './geometry'
import { usePointerLight } from './usePointerLight'

const THREADS = 30
const COUNTER_THREADS = 22

/** A small pink light inside a wider indigo one. Reach is a share of the pointer light's radius */
const PINK = { color: '#f472b6', reach: 0.218, strength: 1 }
const INDIGO = { color: '#818cf8', reach: 0.393, strength: 0.95 }

/** How a light fades from its centre: [distance, opacity] */
const FALLOFF = [[0, 1], [0.3, 0.75], [0.6, 0.28], [0.8, 0.08], [1, 0]]

/** The bloom around lit threads: wide, faint strokes, cheaper than a blur filter. [width, opacity] */
const HALO = [[12, 0.056], [7, 0.088], [3.5, 0.138]]

type LightProps = {
	light: typeof PINK,
	x: MotionValue<number>,
	y: MotionValue<number>,
	radius: MotionValue<number>,
	children: ReactNode,
}

/**
 * A round, soft-edged window that moves over a fully lit board. The board is
 * counter-moved so it stays put, and both are their own layers, so following
 * the pointer moves pixels that are already drawn instead of redrawing them.
 */
function Light({ light, x, y, radius, children }: LightProps) {
	const glass = useRef<HTMLDivElement>(null)
	const board = useRef<SVGSVGElement>(null)
	useLayoutEffect(() => {
		const move = () => {
			// Whole device pixels, so the hairlines stay sharp
			const corner = (centre: number) => Math.round((centre - radius.get() * light.reach) * window.devicePixelRatio) / window.devicePixelRatio
			const left = corner(x.get()), top = corner(y.get())
			if (glass.current) glass.current.style.transform = `translate(${left}px, ${top}px)`
			if (board.current) board.current.style.transform = `translate(${-left}px, ${-top}px)`
		}
		// Both coordinates change in the same frame; move once, when it is time to draw.
		const soon = () => frame.render(move)
		move()
		const stop = [x, y, radius].map(value => value.on('change', soon))
		return () => {
			stop.forEach(off => off())
			cancelFrame(move)
		}
	}, [light, x, y, radius])

	// The pointer light's radius is 0.55 of the board's longer side
	const size = `${2 * 55 * light.reach}cqmax`
	const fade = FALLOFF.map(([at, opacity]) => `rgb(0 0 0 / ${opacity * light.strength}) ${at * 100}%`)

	return (
		<div
			ref={glass}
			className="absolute top-0 left-0 overflow-hidden will-change-transform"
			style={{ width: size, height: size, maskImage: `radial-gradient(closest-side, ${fade.join(', ')})` }}
		>
			<svg ref={board} className="absolute top-0 left-0 h-[100cqh] w-[100cqw] max-w-none will-change-transform" stroke={light.color}>
				{children}
			</svg>
		</div>
	)
}

/**
 * The hero's string-art board at full reach: two corner envelopes whose pins
 * run the width of the viewport, strung in on load. The threads stay grey
 * except around a point of light that follows the pointer, so the board reads
 * as thread catching light rather than lines on a grid.
 *
 * The threads string in from the first paint, without scripts. The light is
 * nine more copies of them, so it is only added once they are strung, or every
 * frame of the stringing would draw all ten.
 *
 * `quiet` is the board behind the other pages: only the corner opposite the
 * text, and a dimmer light.
 */
export default function HeroLoom({ quiet = false }: { quiet?: boolean }) {
	const threadsId = `${useId()}-threads`
	const boardRef = useRef<HTMLDivElement | null>(null)
	const reduceMotion = useReducedMotion()
	const pointer = usePointerLight(boardRef, width => {
		// Phones have an empty corner for it. In between, it sits under the header's links and beside the text.
		if (width < 768) return [0.92, 0.06]
		if (width < 1100) return [1, 0.32]
		return quiet ? [0.86, 0.32] : [0.78, 0.28]
	}, !reduceMotion)
	const [lit, setLit] = useState(false)
	useEffect(() => {
		let gone = false
		const light = async () => {
			// Looked at again afterwards: a turned phone or resized window starts stringing the other board.
			for (let stringing; (stringing = boardRef.current?.getAnimations({ subtree: true }) ?? []).length;) {
				await Promise.allSettled(stringing.map(thread => thread.finished))
				if (gone) return
			}
			setLit(true)
		}
		void light()
		return () => { gone = true }
	}, [])

	const desktop = useMemo(() => quiet ? cornerEnvelope('tr', 24, 0.55, 1.1) : [
		...cornerEnvelope('tr', THREADS, 0.8, 1.3),
		...cornerEnvelope('bl', COUNTER_THREADS, 0.62, 0.95),
	], [quiet])
	const mobile = useMemo(() => quiet ? cornerEnvelope('tr', 18, 0.9, 0.7) : [
		...cornerEnvelope('tr', 22, 1.15, 0.72),
		...cornerEnvelope('bl', 18, 0.9, 0.42),
	], [quiet])

	const board = (draw: 'load' | 'none') => (
		<>
			<Threads threads={desktop} draw={draw} stagger={0.014} className="hidden md:block" />
			<Threads threads={mobile} draw={draw} stagger={0.02} className="md:hidden" />
		</>
	)

	return (
		<div ref={boardRef} aria-hidden="true" className="@container-size absolute inset-0 overflow-hidden">
			<svg className="absolute inset-0 h-full w-full overflow-hidden" fill="none" stroke="#a3a3a3" strokeWidth="1" opacity="0.2">
				{board('load')}
			</svg>

			{lit && (
				<div data-lit className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none starting:opacity-0 ${quiet ? 'opacity-60' : ''}`}>
					<svg className="absolute h-0 w-0">
						<defs><g id={threadsId} fill="none">{board('none')}</g></defs>
					</svg>
					{[INDIGO, PINK].map(light => (
						<Light key={light.color} light={light} {...pointer}>
							{HALO.map(([width, opacity]) => (
								<use key={width} href={`#${threadsId}`} strokeWidth={width} opacity={opacity} />
							))}
							<use href={`#${threadsId}`} strokeWidth="1" />
						</Light>
					))}
				</div>
			)}
		</div>
	)
}
