'use client'
import { AnimatePresence, LazyMotion, MotionConfig, useReducedMotion } from "motion/react"
import * as m from "motion/react-m"
import { usePathname } from "next/navigation";
import { useRef, useState } from "react"
import SiteLink from "./SiteLink"

const LINKS = [
	{ href: "/", label: "Home" },
	{ href: "/contact-me", label: "Contact Me" },
	{ href: "/blog", label: "Blog" },
	{ href: "/sidequests", label: "Sidequests" },
	{ href: "/about", label: "About" },
];

/** The part that animates is a separate download, so it doesn't hold up the page. Until it is here the menu opens without. */
let animated = false
const animations = () => import("./menuAnimations").then(({ default: features }) => {
	animated = true
	return features
})

const Menu = () => {
	const [open, setOpen] = useState(false);
	const buttonRef = useRef<HTMLButtonElement | null>(null);
	const pathname = usePathname();
	const reduceMotion = useReducedMotion();
	// The links are about to go, so focus goes back to the button.
	const closeMenu = () => {
		setOpen(false)
		buttonRef.current?.focus()
	}
	return (
		<nav aria-label="Site">
			<LazyMotion features={animations} strict>
				<MotionConfig reducedMotion="user" transition={reduceMotion ? { duration: 0 } : undefined}>
					<m.div
						tabIndex={-1}
						className="site-menu
							absolute top-10 left-4 md:left-10 p-4 outline-none
							border-solid bg-neutral-800  overflow-hidden
							flex flex-row items-start md:items-center z-50 "
						style={{ borderRadius: 26 }}
						initial="close"
						animate={open ? 'open' : 'close'}
						onKeyDown={(e) => {
							if (e.key !== 'Escape' || !open) return
							closeMenu()
						}}
						onBlur={(e) => {
							// Leaving closes it, so it doesn't stay on top of the page. Moving focus out of the
							// document has no relatedTarget; a click on the menu's own padding does, see tabIndex.
							if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
						}}
					>

						<button
							ref={buttonRef}
							type="button"
							aria-label="Menu"
							aria-expanded={open}
							onClick={() => setOpen(o => !o)}
							className="group -m-4 rounded-full p-4 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-indigo-300"
						>
							<m.svg aria-hidden="true" width="20" height="20" viewBox="0,0 40,40">
								<m.line
									className="stroke-white stroke-[5px] group-hover:stroke-white/50 transition-all duration-300"
									variants={{
										open: {
											x1: 4,
											y1: 4,
											x2: 36,
											y2: 36,
										},
										close: {
											x1: 0,
											y1: 4,
											x2: 40,
											y2: 4,
										},
									}}
								/>
								<m.line
									className="stroke-white stroke-[5px] group-hover:stroke-white/50 transition-all duration-300"
									variants={{
										open: {
											x1: 4,
											y1: 36,
											x2: 36,
											y2: 4,
										},
										close: {
											x1: 0,
											y1: 36,
											x2: 40,
											y2: 36,
										},
									}}
								/>
								<m.line
									className="stroke-white stroke-[5px] group-hover:stroke-white/50 transition-all duration-300"
									variants={{
										open: {
											x1: 20,
											y1: 20,
											x2: 20,
											y2: 20,
										},
										close: {
											x1: 0,
											y1: 20,
											x2: 40,
											y2: 20,
										},
									}}
								/>
							</m.svg>
						</button>

						<AnimatePresence >
							{open && (
								// The size itself is animated, not a scale of the whole menu, so the corners and the icon
								// keep their shape. The padding is on the inner div, or the width couldn't reach 0.
								// In a row the links are as tall as the icon, so only the width changes.
								<m.div
									initial={animated && { width: 0, height: 0 }}
									animate={{ width: 'auto', height: 'auto' }}
									exit={{ width: 0, height: 0 }}
									className="shrink-0 md:h-5!"
								>
									<div className="flex w-max flex-col gap-2 px-4 md:h-full md:flex-row md:items-center md:gap-8 md:px-8">
										{LINKS.map(({ href, label }) => (
											<m.div
												key={href}
												className="text-nowrap"
												initial={animated && { opacity: 0, x: -30, y: -5 }}
												animate={{ opacity: 1, x: 0, y: 0 }}
												exit={{ opacity: 0, x: 10, y: 5 }}
											>
												<SiteLink
													href={href}
													aria-current={pathname === href ? "page" : undefined}
													// The link moves focus to where it leads, unless that opens in a new tab or window.
													onClick={(e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ? closeMenu() : setOpen(false)}
													className="block py-1 transition-colors hover:text-indigo-200 aria-[current=page]:text-indigo-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300 rounded px-1 -mx-1 md:py-0"
												>
													{label}
												</SiteLink>
											</m.div>
										))}
									</div>
								</m.div>
							)}
						</AnimatePresence>
					</m.div>
				</MotionConfig>
			</LazyMotion>
			{/* The same menu without scripts: same place, icon and links, opened by the browser itself. */}
			<noscript>
				<style>{`.site-menu { display: none !important } .plain-menu summary::-webkit-details-marker { display: none }`}</style>
				<details className="plain-menu absolute left-4 top-10 z-50 rounded-[26px] bg-neutral-800 p-4 md:left-10 open:md:flex open:md:items-center">
					<summary aria-label="Menu" className="-m-4 w-fit list-none rounded-full p-4">
						<svg aria-hidden="true" width="20" height="20" viewBox="0 0 40 40" className="stroke-white stroke-[5px]">
							<path d="M0 4H40M0 20H40M0 36H40" />
						</svg>
					</summary>
					<ul className="flex flex-col gap-2 px-4 pt-4 md:flex-row md:gap-8 md:px-8 md:pt-0">
						{LINKS.map(({ href, label }) => <li key={href}><a href={href} className="block py-1 md:py-0">{label}</a></li>)}
					</ul>
				</details>
			</noscript>
		</nav>
	)
}

export default Menu;
