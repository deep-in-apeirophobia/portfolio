import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ExternalLink from "@/components/ExternalLink";
import PageMain from "@/components/PageMain";
import SectionLink from "@/components/SectionLink";
import { projectId } from "@/components/projects/projectId";
import { GITHUB_URL, LINKEDIN_URL } from "@/lib/contact";
import { pageMetadata } from "@/lib/metadata";
import { PROJECTS } from "@/lib/projects";
import photo from "../../../public/profile-small.jpg";

export const metadata: Metadata = pageMetadata({
	title: "About · Atrin Hojjat",
	description: "Atrin Hojjat is a full-stack developer and Lead Developer at Logo Diffusion. What Atrin has built, for whom, and with what.",
	path: "/about",
});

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
			title="Hi, I'm Atrin!"
			intro="I'm a full-stack developer. Since 2023 I've been Lead Developer at Logo Diffusion, an AI logo generator with 1.4m+ users. I'm responsible for the web app, the backend, payments and hosting."
		>
			<div className="mt-8 px-(--gutter)">
				<div className="max-w-2xl space-y-5 text-lg leading-relaxed text-pretty">
					<p>
						For Infoflo I built six business tools on my own: a planner, charts, a flow designer, a page builder, forms and tables. For Du Protect Solutions I built an iOS and Android app, and its backend, that puts a roadside stop on a video call. Before that I worked on an online clinic and a marketplace for wood.
					</p>
					<p>
						Most of it is React, Next.js or Vue in front, and Django, FastAPI or Go behind. I run it too, with Docker and Kubernetes.
					</p>
					<p>
						When nobody is asking, I build things like <ExternalLink href="https://nightsky.atrin.dev" className={link}>a star chart that teaches you the constellations</ExternalLink> and <ExternalLink href="https://github.com/deep-in-apeirophobia/what-was-that-about" className={link}>a desktop app that makes long recordings searchable</ExternalLink>. The small ones live in <Link href="/sidequests" className={link}>Sidequests</Link>.
					</p>
				</div>
			</div>

			<section aria-labelledby="work-title" className="mt-20 px-(--gutter)">
				<h2 id="work-title" className="text-section text-stone-50">Where I&apos;ve worked</h2>
				<ul className="mt-8 max-w-5xl border-b border-stone-800">
					{WORK.map(({ name, role, years, stack }) => (
						<li key={name} className="grid gap-x-8 gap-y-1 border-t border-stone-800 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_7rem] md:items-baseline">
							<h3 className="text-item text-stone-50">
								<SectionLink href={`/#${projectId(name)}`} className="inline-block rounded-sm py-1.5 underline decoration-stone-700 decoration-1 underline-offset-[6px] transition-colors hover:decoration-stone-300">{name}</SectionLink>
							</h3>
							<p>
								{role}
								<span className="mt-1 block text-sm leading-6 text-stone-400"><span className="sr-only">Built with </span>{stack.join(" · ")}</span>
							</p>
							<p className="tabular-nums text-stone-400 md:text-right">{years}</p>
						</li>
					))}
				</ul>
				<p className="mt-6 flex flex-wrap gap-x-7">
					<SectionLink href="/#projects" className={`${link} py-2.5`}>See the projects</SectionLink>
					<ExternalLink href={LINKEDIN_URL} className={`${link} py-2.5`}>LinkedIn</ExternalLink>
					<ExternalLink href={GITHUB_URL} className={`${link} py-2.5`}>GitHub</ExternalLink>
				</p>
			</section>
		</PageMain>
	);
}
