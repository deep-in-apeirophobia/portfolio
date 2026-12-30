import type { Metadata } from "next";
import Projects from "@/components/projects/Projects";
import HeroCopy from "@/components/HeroCopy";
import KeepPlace from "@/components/KeepPlace";
import Services from "@/components/Services";
import HeroLoom from "@/components/string-art/HeroLoom";
import LatestPosts from "@/components/blog/LatestPosts";
import { SITE_URL } from "@/lib/blog/data";
import { GITHUB_URL, LINKEDIN_URL } from "@/lib/contact";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/metadata";

// The latest posts are the only thing here that changes. Said outright because a failed
// blog read can leave the page with no refresh time, or an hour-long one.
export const revalidate = 60

/** Who the site is about, for search engines. */
const PERSON = {
	"@context": "https://schema.org",
	"@type": "Person",
	name: "Atrin Hojjat",
	jobTitle: "Full-stack developer",
	url: SITE_URL,
	sameAs: [GITHUB_URL, LINKEDIN_URL],
};

export const metadata: Metadata = pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" });

export default function Home() {
	return (
		<main>
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
			<KeepPlace />
			<section aria-labelledby="hero-title" className="relative flex min-h-svh w-full items-center overflow-hidden">
				<HeroLoom />
				<HeroCopy className="relative z-10 w-full px-(--gutter) pb-16 pt-28 md:pb-24 md:pt-32" />
			</section>

			<Services />

			<Projects />

			<LatestPosts />
		</main>
	);
}
