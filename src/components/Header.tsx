"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import photo from "../../public/profile-small.jpg"
import { PAGES } from "@/lib/nav"
import Menu from "./Menu"

/** Scrolling less than this in one go doesn't count as a change of direction, in px. */
const NUDGE = 6

/**
 * Atrin's name and the way around the site. At the top of a page it is part
 * of the page. Further down it is out of the way while the visitor scrolls on
 * and slides in as soon as they scroll back up, or when focus moves into it.
 */
export default function Header() {
	const [place, setPlace] = useState<'top' | 'away' | 'back'>('top')
	const header = useRef<HTMLElement>(null)
	const pathname = usePathname()

	useEffect(() => {
		let last = window.scrollY
		const onScroll = () => {
			const y = Math.max(0, window.scrollY)
			if (y <= 0) {
				last = y
				return setPlace('top')
			}
			// Until it has left the window it scrolls with the page, like anything else on it.
			const height = header.current?.offsetHeight ?? 0
			if (Math.abs(y - last) < NUDGE) return
			const down = y > last
			last = y
			if (!down) return setPlace(was => was === 'top' ? was : 'back')
			if (y > height && !header.current?.querySelector(':focus-visible, [aria-expanded=true]')) setPlace('away')
		}
		onScroll()
		window.addEventListener('scroll', onScroll, { passive: true })
		return () => window.removeEventListener('scroll', onScroll)
	}, [])

	return (
		<header
			ref={header}
			onFocus={() => setPlace(was => was === 'away' ? 'back' : was)}
			className={`inset-x-0 top-0 z-50 flex items-center justify-between gap-6 px-(--gutter) ${
				place === 'top'
					? 'absolute h-24 md:h-28'
					: `fixed h-14 border-b border-stone-800 bg-stone-950 transition-transform duration-200 ease-out motion-reduce:transition-none ${place === 'away' ? '-translate-y-full' : ''}`
			}`}
		>
			<Link href="/" aria-label="Atrin Hojjat, home" className="flex items-center gap-3 rounded-full py-1 pr-2">
				<Image src={photo} alt="" width={36} height={36} loading="eager" className="size-9 rounded-full" />
				<span className="font-script text-2xl leading-none whitespace-nowrap text-stone-50">Atrin Hojjat</span>
			</Link>

			<nav aria-label="Site" className="flex items-center">
				<ul className="flex gap-x-5 max-md:hidden lg:gap-x-9">
					{PAGES.map(({ href, label }) => (
						<li key={href}>
							<Link
								href={href}
								aria-current={pathname === href ? "page" : undefined}
								className="block rounded-sm py-2.5 text-stone-300 transition-colors hover:text-white aria-[current=page]:text-indigo-300"
							>
								{label}
							</Link>
						</li>
					))}
				</ul>
				{/* The button needs scripts. Without them a link to the same pages in the footer takes its place. */}
				<div className="menu-button relative size-13 md:hidden">
					<Menu pathname={pathname} />
				</div>
				<noscript>
					<style>{`.menu-button { display: none }`}</style>
					<a href="#site-links" className="block py-2.5 underline underline-offset-4 md:hidden">Pages</a>
				</noscript>
			</nav>
		</header>
	)
}
