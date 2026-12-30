'use client'
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from "motion/react"
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react"

const LINKS = [
	{ href: "/", label: "Home" },
	{ href: "/contact-me", label: "Contact Me" },
	{ href: "/blog", label: "Blog" },
	{ href: "/sidequests", label: "Sidequests" },
	{ href: "/about", label: "About" },
];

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
		<MotionConfig reducedMotion="user" transition={reduceMotion ? { duration: 0 } : undefined}>
			<motion.div
				tabIndex={-1}
				className="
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
					<motion.svg width="20" height="20" viewBox="0,0 40,40">
						<motion.line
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
						<motion.line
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
						<motion.line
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
					</motion.svg>
				</button>

				<AnimatePresence >
					{open && (
						// The size itself is animated, not a scale of the whole menu, so the corners and the icon
						// keep their shape. The padding is on the inner div, or the width couldn't reach 0.
						// In a row the links are as tall as the icon, so only the width changes.
						<motion.div
							initial={{ width: 0, height: 0 }}
							animate={{ width: 'auto', height: 'auto' }}
							exit={{ width: 0, height: 0 }}
							className="shrink-0 md:h-5!"
						>
							<div className="flex w-max flex-col gap-2 px-4 md:h-full md:flex-row md:items-center md:gap-8 md:px-8">
								{LINKS.map(({ href, label }) => (
									<motion.div
										key={href}
										className="text-nowrap"
										initial={{ opacity: 0, x: -30, y: -5 }}
										animate={{ opacity: 1, x: 0, y: 0 }}
										exit={{ opacity: 0, x: 10, y: 5 }}
									>
										<Link
											href={href}
											aria-current={pathname === href ? "page" : undefined}
											onClick={closeMenu}
											className="block py-1 transition-colors hover:text-indigo-200 aria-[current=page]:text-indigo-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300 rounded px-1 -mx-1 md:py-0"
										>
											{label}
										</Link>
									</motion.div>
								))}
							</div>
						</motion.div>
					)}
				</AnimatePresence>
			</motion.div>
		</MotionConfig>
	)
}

export default Menu;
