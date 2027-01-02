import type { Metadata } from "next";
import ExternalLink from "@/components/ExternalLink";
import EmailButton from "@/components/EmailButton";
import PageMain from "@/components/PageMain";
import { CopyButton } from "@/components/blog/CopyButton";
import { CONTACT } from "@/content/site";
import Facts from "@/components/Facts";
import { BLUESKY_URL, GITHUB_URL, LINKEDIN_URL, PRIMARY_EMAIL, SECONDARY_EMAIL } from "@/lib/contact";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({ title: CONTACT.title, description: CONTACT.description, path: "/contact-me" });

const ELSEWHERE = [
	{ label: "LinkedIn", href: LINKEDIN_URL, text: "atrin-h" },
	{ label: "GitHub", href: GITHUB_URL, text: "deep-in-apeirophobia" },
	{ label: "Bluesky", href: BLUESKY_URL, text: "atrin.dev" },
	{ label: "Second email", href: `mailto:${SECONDARY_EMAIL}`, text: SECONDARY_EMAIL },
];

const link = "inline-block rounded-sm py-2.5 text-stone-100 underline decoration-stone-600 underline-offset-4 transition-colors wrap-anywhere hover:decoration-stone-300";

export default function Contact() {
	return (
		<PageMain
			title={CONTACT.heading}
			intro={CONTACT.intro}
		>
			<div className="mt-10 px-(--gutter)">
				<div className="flex flex-wrap items-center gap-x-4 gap-y-3">
					<EmailButton className="min-h-14 px-8 text-xl" />
					<CopyButton text={PRIMARY_EMAIL} label="Copy address" className="min-h-11 px-3 text-base text-stone-200 underline decoration-stone-600 underline-offset-4 max-sm:-ml-3" />
				</div>
				<Facts className="mt-16 max-w-2xl" />
				<dl className="mt-4 max-w-2xl border-t border-stone-800 pt-4">
					{ELSEWHERE.map(({ label, href, text }) => (
						// Beside its label where there is room for the longest of them, otherwise under it.
						// (Media queries in rem count the browser's text size too.)
						<div key={label} className="items-baseline gap-x-6 max-[24rem]:pt-3 min-[24rem]:flex">
							<dt className="shrink-0 text-stone-400 min-[24rem]:w-26">{label}</dt>
							<dd className="min-w-0">
								{href.startsWith("mailto:") ? <a href={href} className={link}>{text}</a> : <ExternalLink href={href} className={link}>{text}</ExternalLink>}
							</dd>
						</div>
					))}
				</dl>
			</div>
		</PageMain>
	);
}
