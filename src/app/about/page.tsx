import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageMain from "@/components/PageMain";
import { projectId } from "@/components/projects/projectId";
import { pageMetadata } from "@/lib/metadata";
import { PROJECTS } from "@/lib/projects";
import photo from "../../../public/profile-small.jpg";

export const metadata: Metadata = pageMetadata({
	title: "About · Atrin Hojjat",
	description: "Atrin Hojjat is a full-stack developer and Lead Developer at Logo Diffusion. What Atrin has built, for whom, and with what.",
	path: "/about",
});

const link = "rounded-sm text-stone-50 underline decoration-stone-500 underline-offset-4 transition-colors hover:decoration-white";

/** The paid work, from the project list: "Lead Developer, 2023 to now" is a role and its years. */
const ROLES = PROJECTS.flatMap(({ name, caption, role }) => {
	const [, title, years] = role?.match(/^(.*), (\d{4}.*)$/) ?? [];
	return title ? [{ name, caption, title, years }] : [];
});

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
			intro="I'm a full-stack developer. Since 2023 I've been Lead Developer at Logo Diffusion, an AI logo generator with 1.4m+ users, where I lead the web app, the backend, payments and hosting."
		>
			<div className="mt-8 max-w-2xl space-y-5 px-(--gutter) text-lg leading-relaxed text-pretty">
				<p>
					The rest of my work has been all sizes. For Infoflo I built a set of business tools on my own: a planner, charts, automations, a page builder, forms and tables. I built the iOS and Android app, and the backend behind it, for a service that puts roadside stops on a video call. Before that I worked on an online clinic and a marketplace for wood.
				</p>
				<p>
					Most of it is React, Next.js or Vue in front, and Django, FastAPI or Go behind. I run it too, with Docker and Kubernetes.
				</p>
				<p>
					When nobody is asking, I build things like <a href="https://nightsky.atrin.dev" className={link}>a star chart that teaches you the constellations</a>, and <a href="https://github.com/deep-in-apeirophobia/what-was-that-about" className={link}>a desktop app that makes long recordings searchable</a>. The small ones live in <Link href="/sidequests" className={link}>Sidequests</Link>.
				</p>
			</div>

			<section aria-labelledby="work-title" className="mt-20 px-(--gutter)">
				<h2 id="work-title" className="text-section text-stone-50">Where I&apos;ve worked</h2>
				<ul className="mt-8 max-w-4xl border-b border-stone-800">
					{ROLES.map(({ name, caption, title, years }) => (
						<li key={name} className="grid gap-x-8 gap-y-1 border-t border-stone-800 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_7rem] md:items-baseline">
							<h3 className="text-item text-stone-50">
								<Link href={`/#${projectId(name)}`} className="inline-block rounded-sm py-1.5 transition-colors hover:text-indigo-200">{name}</Link>
							</h3>
							<p>{title}<span className="block text-sm text-stone-400">{caption}</span></p>
							<p className="tabular-nums text-stone-400 md:text-right">{years}</p>
						</li>
					))}
				</ul>
				<p className="mt-6">
					<Link href="/#projects" className={`${link} inline-block py-2.5`}>See the projects</Link>
				</p>
			</section>
		</PageMain>
	);
}
