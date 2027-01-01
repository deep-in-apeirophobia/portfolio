import type { Metadata } from "next";
import Image from "next/image";
import ExternalLink from "@/components/ExternalLink";
import PageMain from "@/components/PageMain";
import SiteLink from "@/components/SiteLink";
import { projectId } from "@/components/projects/projectId";
import Facts from "@/components/Facts";
import { ABOUT } from "@/content/site";
import { PROJECTS } from "@/content/projects";
import { BLUESKY_URL, GITHUB_URL, LINKEDIN_URL } from "@/lib/contact";
import { pageMetadata } from "@/lib/metadata";
import photo from "../../../public/profile-small.jpg";

export const metadata: Metadata = pageMetadata({ title: ABOUT.title, description: ABOUT.description, path: "/about" });

const link = "rounded-sm text-stone-50 underline decoration-stone-500 underline-offset-4 transition-colors hover:decoration-white";

/** The projects done for someone else, which are the ones with years. */
const WORK = PROJECTS.filter((project) => project.years);

export default function About() {
	return (
		<PageMain
			before={
				<Image
					src={photo}
					alt="Portrait of Atrin, with dark curly hair and a white hoodie, looking down."
					width={144}
					height={144}
					loading="eager"
					fetchPriority="high"
					className="mb-8 size-28 rounded-full md:size-36"
				/>
			}
			title={ABOUT.heading}
			intro={ABOUT.intro}
		>
			<div className="mt-8 px-(--gutter)">
				<div className="max-w-2xl space-y-5 text-lg leading-relaxed text-pretty">
					{ABOUT.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
				</div>
				<Facts className="mt-12 max-w-2xl" />
			</div>

			<section aria-labelledby="work-title" className="mt-20 px-(--gutter)">
				<h2 id="work-title" className="text-section text-stone-50 text-balance">{ABOUT.work}</h2>
				<ul className="mt-8 max-w-5xl border-b border-stone-800">
					{WORK.map(({ name, role, years, stack }) => (
						<li key={name} className="grid gap-x-8 gap-y-1 border-t border-stone-800 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_7rem] md:items-baseline">
							<h3 className="text-item text-stone-50">
								<SiteLink href={`/#${projectId(name)}`} className="inline-block rounded-sm py-1.5 underline decoration-stone-700 decoration-1 underline-offset-[6px] transition-colors hover:decoration-stone-300">{name}</SiteLink>
							</h3>
							<p>
								{role}
								<span className="mt-1 block text-sm leading-6 text-stone-400"><span className="sr-only">Built with </span>{stack.slice(0, 4).join(" · ")}</span>
							</p>
							<p className="tabular-nums text-stone-400 md:text-right">{years}</p>
						</li>
					))}
				</ul>
				<p className="mt-6 flex flex-wrap gap-x-7">
					<SiteLink href="/#projects" className={`${link} py-2.5`}>See the projects</SiteLink>
					<ExternalLink href={LINKEDIN_URL} className={`${link} py-2.5`}>LinkedIn</ExternalLink>
					<ExternalLink href={GITHUB_URL} className={`${link} py-2.5`}>GitHub</ExternalLink>
					<ExternalLink href={BLUESKY_URL} className={`${link} py-2.5`}>Bluesky</ExternalLink>
				</p>
			</section>
		</PageMain>
	);
}
