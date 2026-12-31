"use client"

import { usePathname } from "next/navigation"
import { AVAILABILITY } from "@/lib/contact"
import EmailButton from "./EmailButton"
import Eye from "./string-art/Eye"

/** Pages with their own way to write to Atrin, and the editor, which has no visitors to invite. */
const WITHOUT = ["/contact-me", "/blog/write"]

export default function FooterCall() {
	if (WITHOUT.includes(usePathname())) return null
	return (
		<div className="flex items-center justify-between gap-x-10 pb-14 pt-16 max-md:flex-col max-md:items-start max-md:gap-y-8 md:pt-24">
			<div>
				<p className="max-w-xl text-section text-stone-50 text-balance">
					Got an app to build, or one that has to stay up? Tell me about it.
				</p>
				<div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
					<EmailButton />
					<p className="text-stone-400">{AVAILABILITY}</p>
				</div>
			</div>
			<Eye className="aspect-square w-[min(10rem,100%)] shrink-0 max-md:order-first md:w-56 lg:w-64" />
		</div>
	)
}
