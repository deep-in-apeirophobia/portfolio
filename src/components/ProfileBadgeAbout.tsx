"use client"

import { motion, MotionConfig } from "motion/react"
import Image from "next/image"
import { useState } from "react"
import photo from "../../public/profile-small.jpg"

export default function ProfileBadgeAbout({ as = 'span' }: { as?: 'h1' | 'span' }) {
	const Greeting = as === 'h1' ? motion.h1 : motion.span
	// Once it has slid open, large or widely spaced text may wrap instead of being cut.
	const [open, setOpen] = useState(false)

	return (
		<MotionConfig reducedMotion="user">
			<div
				className="
					rounded-full  group 
					overflow-hidden relative max-w-full
					 md:p-4 min-h-[100px]"
			>
				<div className="
					w-full h-full
					bg-linear-to-r/srgb from-indigo-500 to-teal-400 
					absolute -left-full -top-5 
					group-hover:left-full group-hover:top-5 transition-all duration-700 -z-10">
				</div>

				<motion.div 
					layout
					className="
						rounded-full  border-solid bg-neutral-900  overflow-hidden
						flex flex-row items-center z-20 text-3xl max-[333px]:text-2xl md:text-5xl"
				>


					<motion.div className="overflow-hidden rounded-full w-[100px] h-[100px] shrink-0">
						<Image 
							src={photo}
							alt=""
							loading="eager"
							fetchPriority="high"
							width={100}
							height={100}
						/>
					</motion.div>
					<Greeting
						initial={{ opacity: 0, x: -30, width: 0}}
						animate={{ opacity: 1, x: 0, width: '14ch'}}
						exit={{ opacity: 0, x: 10, width: 0}}
						onAnimationComplete={() => setOpen(true)}
						className={`px-4 overflow-hidden ${open ? 'min-w-min' : 'text-nowrap'}`}
					>
						Hi, I&apos;m Atrin!
					</Greeting>
				</motion.div>
			</div>
		</MotionConfig>
	)
}
