"use client"

import { usePathname } from "next/navigation"
import { AVAILABILITY, FOOTER } from "@/content/site"
import { BLUESKY_URL, GITHUB_URL, LINKEDIN_URL } from "@/lib/contact"
import EmailButton from "./EmailButton"
import ExternalLink from "./ExternalLink"
import FooterGraphic from "./FooterGraphic"

const PROFILES = [
	{ href: LINKEDIN_URL, label: "LinkedIn" },
	{ href: GITHUB_URL, label: "GitHub" },
	{ href: BLUESKY_URL, label: "Bluesky" },
]

/** The end of every page: a way to get in touch. Centered on phones. */
export default function Footer() {
	// The blog's editor has no visitors to invite.
	if (usePathname() === "/blog/write") return null
	return (
		<footer className="flex items-center justify-between gap-x-10 gap-y-8 bg-black px-(--gutter) py-14 max-md:flex-col max-md:text-center md:py-16">
			<div className="min-w-0">
				<p className="max-w-xl text-section text-stone-50 text-balance">{FOOTER}</p>
				<div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 max-md:justify-center">
					<EmailButton />
					<p className="text-stone-400 text-balance">{AVAILABILITY}</p>
				</div>
				<ul aria-label="Profiles" className="mt-6 flex flex-wrap gap-x-7 max-md:justify-center">
					{PROFILES.map(({ href, label }) => (
						<li key={href}>
							<ExternalLink href={href} rel="me" className="inline-block rounded-sm py-2.5 text-stone-300 transition-colors hover:text-white">{label}</ExternalLink>
						</li>
					))}
				</ul>
			</div>
			<div className="size-[min(12.5rem,60vw)] shrink-0 max-md:order-first md:size-56 lg:size-72">
				<FooterGraphic />
			</div>
		</footer>
	)
}
