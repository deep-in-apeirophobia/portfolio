import Link from "next/link"
import { GITHUB_URL, LINKEDIN_URL } from "@/lib/contact"
import { PAGES } from "@/lib/nav"
import ExternalLink from "./ExternalLink"
import FooterCall from "./FooterCall"
import SectionLink from "./SectionLink"

const link = "inline-block rounded-sm py-2.5 text-stone-300 transition-colors hover:text-white"

/** The end of every page: a way to get in touch, then the way on to everything else. */
export default function Footer() {
	return (
		<footer className="px-(--gutter) pb-8">
			<FooterCall />
			<div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-4 border-t border-stone-800 pt-6">
				<nav id="site-links" aria-label="Footer">
					<ul className="flex flex-wrap gap-x-7">
						<li><Link href="/" className={link}>Home</Link></li>
						{PAGES.map(({ href, label }) => (
							<li key={href}><SectionLink href={href} className={link}>{label}</SectionLink></li>
						))}
					</ul>
				</nav>
				<ul aria-label="Profiles" className="flex flex-wrap gap-x-7">
					<li><ExternalLink href={GITHUB_URL} rel="me" className={link}>GitHub</ExternalLink></li>
					<li><ExternalLink href={LINKEDIN_URL} rel="me" className={link}>LinkedIn</ExternalLink></li>
				</ul>
			</div>
		</footer>
	)
}
