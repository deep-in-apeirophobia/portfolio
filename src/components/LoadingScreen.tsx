"use client"
import React, { useRef, useCallback, useContext, useState, createContext, useEffect } from "react"


type Phase = 'loading' | 'leaving' | 'gone'

type Hold = () => () => void;
export const LoadingScreenContext = createContext<Hold | null>(null)

const MAX_WAIT_MS = 5000

export default function LoadingScreenProvider({
	children
}: { children: React.ReactNode }) {
	const holds = useRef(new Set<symbol>());
	const check = useRef(() => { });
	const [phase, setPhase] = useState<Phase>('loading')


	const hold = useCallback(() => {
		const id = Symbol()
		holds.current.add(id)

		return () => {
			holds.current.delete(id)
		}
	}, []);

	useEffect(() => {
		let cancelled = false;
		let fontsReady = false;

		const reveal = () => {
			if (!cancelled) setPhase(p => p === 'loading' ? 'leaving' : p)
		}

		check.current = () => {
			if (!fontsReady || holds.current.size > 0) return;

			requestAnimationFrame(() => requestAnimationFrame(() => {
				if (holds.current.size === 0) reveal();
			}))
		}

		document.fonts.ready.then(() => {
			fontsReady = true
			check.current()
		})

		const timeout = setTimeout(reveal, MAX_WAIT_MS)

		return () => {
			cancelled = true
			clearTimeout(timeout)
		}
	}, [])

	return (
		<LoadingScreenContext.Provider value={hold}>
			{children}

			{phase !== 'gone' && (
				<LoadingScreenOverlay phase={phase} onHidden={() => setPhase('gone')} />
			)}
		</LoadingScreenContext.Provider>

	)
}
const STEPS = 10
const WIDTH = 100
const LINES = [...Array(STEPS)].flatMap((_, i) => {
	const pos = (i + 1) * (WIDTH / STEPS)
	return [
		{
			x1: 0, y1: pos, x2: pos, y2: 100,
		},
		{
			x1: 0, y1: 100 - pos, x2: pos, y2: 0,
		},
		{
			x1: pos, y1: 0, x2: 100, y2: pos,
		},
		{
			x1: pos, y1: 100, x2: 100, y2: 100 - pos,
		},
	]
})

const GRADIENT = [
	{ offset: '0%', color: '#c084fc', tint: '#d8b4fe' },
	{ offset: '50%', color: '#ec4899', tint: '#f472b6' },
	{ offset: '100%', color: '#ef4444', tint: '#f87171' },
]


export const useLoadingHold = (value: boolean) => {
	const hold = useContext(LoadingScreenContext)


	useEffect(() => {
		if (value || !hold) return;
		return hold()
	}, [value, hold]);
}


export function LoadingScreenOverlay({
	phase, onHidden
}: { phase: Phase, onHidden: () => void }) {
	return (
		<div
			className="page-loader fixed inset-0 z-[10000] grid place-items-center bg-stone-950"
			role="status"
			data-state={phase}
			aria-hidden={phase !== 'loading'}
			onTransitionEnd={(e) => {
				if (e.target === e.currentTarget) onHidden()
			}}
		>
			<svg viewBox="-4 -4 108 108"
				className="w-20 h-20 page-loader-mark" aria-hidden>
				<defs>
					<linearGradient
						id="page-loader-gradient"
						gradientUnits="userSpaceOnUse"
						x1="0" y1="0" x2="100" y2="100"
					>
						{GRADIENT.map(({ offset, color, tint }) => (
							<stop
								key={offset}
								offset={offset}
								stopColor={color}
								style={{ '--tint': tint } as React.CSSProperties}
							/>
						))}
					</linearGradient>
				</defs>

				{LINES.map((line, i) => (
					<line
						key={i}
						{...line}
						pathLength={1}
						stroke="url(#page-loader-gradient)"
						strokeWidth={1}
						strokeLinecap="round"
						style={{ animationDelay: `${Math.floor(Math.pow(71, i) % (LINES.length / 2)) * 110}ms` }}
					/>
				))}
				<span className="sr-only">Loading</span>
			</svg>
		</div>
	)
}
