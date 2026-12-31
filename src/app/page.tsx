import type { Metadata } from "next";
import Chip from "@/components/chip";
import FooterGraphic from "@/components/FooterGraphic";
import ProfileBadge from "@/components/ProfileBadge";
import Projects from "@/components/projects/Projects";
import HeroCopy from "@/components/HeroCopy";
import Services from "@/components/Services";
import HeroLoom from "@/components/string-art/HeroLoom";
import LatestPosts from "@/components/blog/LatestPosts";
import { SITE_URL } from "@/lib/blog/data";
import { GITHUB_URL, LINKEDIN_URL, PRIMARY_EMAIL, SECONDARY_EMAIL } from "@/lib/contact";
import { DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/metadata";

const TECH_FOOTER = ["React", "Vue", "Django", "FastAPI", "Go", "Python", "Docker", "Kubernetes"]

// The latest posts are the only thing here that changes. Said outright because a failed
// blog read can leave the page with no refresh time, or an hour-long one.
export const revalidate = 60

export const metadata: Metadata = pageMetadata({ title: HOME_TITLE, description: DESCRIPTION, path: "/" });

/** Who the site is about, for search engines. */
const PERSON = {
	"@context": "https://schema.org",
	"@type": "Person",
	name: "Atrin Hojjat",
	jobTitle: "Full-stack developer",
	url: SITE_URL,
	sameAs: [GITHUB_URL, LINKEDIN_URL],
};

export default function Home() {
  return (
    <div className="w-full bg-stone-950 ">
			<main>
				<ProfileBadge />
				<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
				<section aria-labelledby="hero-title" className="relative flex min-h-svh w-full items-center overflow-hidden">
					<HeroLoom />
					<HeroCopy className="relative z-10 w-full max-w-6xl px-8 pt-32 pb-24 md:px-20 2xl:px-[150px]" />
				</section>

				<Services />

				<Projects />

				<LatestPosts />
			</main>

			<footer className="bg-black px-12 md:px-20 py-6 w-full flex flex-col md:grid md:grid-cols-3">
				<div className="w-[200px] h-[200px] self-center md:w-[300px] md:h-[300px]">
					<FooterGraphic />
				</div>
				<div className="col-span-2 flex flex-col gap-6 self-center">
					<div className="flex flex-col gap-2">
						<p className="text-5xl [font-family:var(--font-marck-script)]">
							Atrin Hojjat
						</p>
						<p className="text-xl [font-family:var(--font-atma)] ">
							If you&apos;re looking to make an amazing app, don&apos;t hesitate to call! <br/>
							I&apos;m here to guide you through your journey.
						</p>
					</div>

					<p className="flex gap-2 flex-wrap">
						{TECH_FOOTER.map(x => <Chip as="span" key={x}>{x}</Chip>)}
					</p>

					<div className="flex gap-2 max-[19.9rem]:flex-wrap">
						<span>Email:</span>
						<div className="flex flex-col items-start gap-2">
							<Chip as="a" href={`mailto:${PRIMARY_EMAIL}`}>{PRIMARY_EMAIL}</Chip>
							<Chip as="a" href={`mailto:${SECONDARY_EMAIL}`}>{SECONDARY_EMAIL}</Chip>
						</div>
					</div>


				</div>
				
			</footer>
    </div>
  );
}
