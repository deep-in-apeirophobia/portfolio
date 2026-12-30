'use client'
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from "motion/react"
import { useRef, useState } from "react"
import { PAGES } from "@/lib/nav"
import SectionLink from "./SectionLink"

/** The page links on phones, behind a button. Wider windows show them in the header. */
const Menu = ({ pathname }: { pathname: string }) => {
	const [open, setOpen] = useState(false);
	const buttonRef = useRef<HTMLButtonElement | null>(null);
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
				// Laid over the page from the button's corner, so opening it moves nothing else.
				className="absolute right-0 top-0 flex flex-row-reverse items-start overflow-hidden bg-neutral-800 p-4 outline-none"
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
					className="group -m-4 rounded-full p-4 focus-visible:-outline-offset-4"
				>
					<motion.svg aria-hidden="true" className="size-[min(1.25rem,7vw)]" viewBox="0 0 40 40">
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
						<motion.div
							initial={{ width: 0, height: 0 }}
							animate={{ width: 'auto', height: 'auto' }}
							exit={{ width: 0, height: 0 }}
							className="shrink-0"
						>
							<ul className="flex max-h-[calc(100svh-4rem)] w-max max-w-[60vw] flex-col overflow-y-auto overscroll-contain pl-3 pr-8">
								{PAGES.map(({ href, label }) => (
									<motion.li
										key={href}
										className="text-nowrap"
										initial={{ opacity: 0, x: 30, y: -5 }}
										animate={{ opacity: 1, x: 0, y: 0 }}
										exit={{ opacity: 0, x: -10, y: 5 }}
									>
										<SectionLink
											href={href}
											aria-current={pathname === href ? "page" : undefined}
											// A link to a section moves focus there itself.
											onClick={() => href.includes('#') ? setOpen(false) : closeMenu()}
											className="block rounded-sm py-2.5 text-lg transition-colors hover:text-indigo-200 aria-[current=page]:text-indigo-300 focus-visible:outline-offset-0"
										>
											{label}
										</SectionLink>
									</motion.li>
								))}
							</ul>
						</motion.div>
					)}
				</AnimatePresence>
			</motion.div>
		</MotionConfig>
	)
}

export default Menu;
