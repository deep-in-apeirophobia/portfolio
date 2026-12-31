import type { Metadata } from "next";
import ExternalLink from "@/components/ExternalLink";
import EmailButton from "@/components/EmailButton";
import PageMain from "@/components/PageMain";
import { CopyButton } from "@/components/blog/CopyButton";
import { AVAILABILITY, GITHUB_URL, LINKEDIN_URL, PRIMARY_EMAIL, SECONDARY_EMAIL } from "@/lib/contact";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
	title: "Contact · Atrin Hojjat",
	description: `Write to Atrin Hojjat at ${PRIMARY_EMAIL}. ${AVAILABILITY}`,
	path: "/contact-me",
});

const ELSEWHERE = [
	{ label: "LinkedIn", href: LINKEDIN_URL, text: "atrin-h" },
	{ label: "GitHub", href: GITHUB_URL, text: "deep-in-apeirophobia" },
	{ label: "Second email", href: `mailto:${SECONDARY_EMAIL}`, text: SECONDARY_EMAIL },
];

const link = "inline-block rounded-sm py-2.5 text-stone-100 underline decoration-stone-600 underline-offset-4 transition-colors wrap-anywhere hover:decoration-stone-300";

export default function Contact() {
	return (
		<PageMain
			title="Get in touch"
			intro={<p>Tell me what you&apos;re building, what you need from me and when you need it. A rough idea is enough to start. {AVAILABILITY}</p>}
		>
			<div className="mt-10 px-(--gutter)">
				<div className="flex flex-wrap items-center gap-x-4 gap-y-3">
					<EmailButton className="min-h-14 px-8 text-xl" />
					<CopyButton text={PRIMARY_EMAIL} label="Copy address" className="min-h-11 px-3 text-base max-sm:-ml-3" />
				</div>
				<dl className="mt-16 w-fit max-w-full border-t border-stone-800 pt-6">
					{ELSEWHERE.map(({ label, href, text }) => (
						// The value goes under its label when large text leaves no room beside it.
						<div key={label} className="flex flex-wrap items-baseline gap-x-6">
							<dt className="w-28 text-stone-400">{label}</dt>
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
