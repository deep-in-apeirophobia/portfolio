"use client"

import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import photo from "../../public/profile-small.jpg"
import { current, PAGES } from "@/lib/nav"
import { firstHeaderPlace, headerPlace, type HeaderPlace } from "./headerPlace"
import Menu from "./Menu"
import SiteLink from "./SiteLink"

/**
 * Atrin's name and the way around the site. At the top of a page it is part
 * of the page. Further down it is out of the way while the visitor scrolls on
 * and slides in as soon as they scroll back up, or when focus moves into it.
 */
export default function Header() {
	const [place, setPlace] = useState<HeaderPlace>('top')
	const header = useRef<HTMLElement>(null)
	const pathname = usePathname()

	useEffect(() => {
		let last = window.scrollY
		const height = () => header.current?.offsetHeight ?? 0
		const frame = requestAnimationFrame(() => setPlace(was => was === 'top' ? firstHeaderPlace(last, height()) : was))
		const onScroll = () => {
			const now = { y: Math.max(0, window.scrollY), last, height: height(), held: !!header.current?.querySelector(':focus-visible, [aria-expanded=true]') }
			setPlace(was => headerPlace(was, now) ?? was)
			if (headerPlace('top', now)) last = now.y
		}
		window.addEventListener('scroll', onScroll, { passive: true })
		return () => {
			cancelAnimationFrame(frame)
			window.removeEventListener('scroll', onScroll)
		}
	}, [])

	return (
		<header
			ref={header}
			onFocus={() => setPlace(was => was === 'away' ? 'back' : was)}
			className={`inset-x-0 top-0 z-50 flex items-center justify-between gap-2 px-(--gutter) ${
				place === 'top'
					? 'absolute h-24 md:h-28'
					: `fixed h-14 border-b border-stone-800 bg-stone-950 transition-transform duration-200 ease-out motion-reduce:transition-none ${place === 'away' ? '-translate-y-full' : ''}`
			}`}
		>
			<SiteLink href="/" aria-label="Atrin Hojjat, home" className="flex min-w-0 items-center gap-[10px] rounded-full py-1 pr-2">
				<Image src={photo} alt="" width={36} height={36} loading="eager" className="size-[36px] shrink-0 rounded-full" />
				<span className="font-script text-[min(1.5rem,6.2vw)] leading-none whitespace-nowrap text-stone-50">Atrin Hojjat</span>
			</SiteLink>

			{/* The links need 56rem to stay clear of the name when a visitor widens the letter spacing. */}
			<nav aria-label="Site" className="flex items-center">
				<ul className="flex gap-x-7 max-[56rem]:hidden lg:gap-x-9">
					{PAGES.map(({ href, label }) => (
						<li key={href}>
							<SiteLink
								href={href}
								aria-current={current(pathname, href)}
								className="block rounded-sm py-2.5 text-stone-300 transition-colors hover:text-white aria-[current]:text-indigo-300"
							>
								{label}
							</SiteLink>
						</li>
					))}
				</ul>
				{/* The button needs scripts. Without them a link to the same pages in the footer takes its place. */}
				<div className="menu-button relative size-[calc(min(1.25rem,7vw)+2rem)] shrink-0 min-[56rem]:hidden">
					<Menu pathname={pathname} />
				</div>
				<noscript>
					<style>{`.menu-button { display: none }`}</style>
					<a href="#site-links" className="block py-2.5 underline underline-offset-4 min-[56rem]:hidden">Pages</a>
				</noscript>
			</nav>
		</header>
	)
}
