/**
 * The words of the site, in the order of its pages. The projects are in
 * projects.ts and the sidequests' cards in sidequests.ts, next to this file.
 * Posts come from Leaflet.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import ExternalLink from "@/components/ExternalLink";
import type { FigureKind } from "@/components/string-art/Figure";
import { PRIMARY_EMAIL } from "@/lib/contact";

/** One short line, under the email button on the home page and at the end of every page. */
export const AVAILABILITY = "Open to new projects, part-time or full-time.";

/** On About and Contact, in this order. */
export const FACTS: { label: string; text: string }[] = [
	{ label: "Experience", text: "7 years" },
	{ label: "Available", text: "Part-time and full-time. Project work comes first, and I'm open to other opportunities too." },
	{ label: "English", text: "Full professional proficiency" },
];

export const HOME = {
	title: "Atrin Hojjat, full-stack developer",
	description:
		"I can help you take a product from the first commit to production and keep it fast as it grows. I'm Atrin, a full-stack developer, and also the lead developer at Logo Diffusion, an AI logo generator with 1.4m+ users.",
	/** The headline is in HeroCopy.tsx, because part of it is set in another font. */
	intro:
		"Hi, I'm Atrin, a full-stack developer. I take products from the first commit to production, then keep them fast and stable as they grow. I'm also the lead developer at Logo Diffusion, an AI logo generator with 1.4m+ users.",
};

export const SERVICES: { name: string; description: string; figure: FigureKind }[] = [
	{
		name: "Scale & operate",
		description: "Docker, Kubernetes, CI/CD, and monitoring with Grafana, Prometheus and ELK, so your app stays up when the traffic shows up.",
		figure: "eye",
	},
	{
		name: "Performance work",
		description: "Finding what's slow and fixing it: profiling, optimization, and lower-level rewrites where they pay off.",
		figure: "parabola",
	},
	{
		name: "Build from scratch",
		description: "New web apps end to end: React and Next.js frontends, Django, FastAPI or Go backends, payments, and real-time chat and video.",
		figure: "cardioid",
	},
	{
		name: "Frontend polish",
		description: "Interfaces with the detail and motion that make people want to keep using your product.",
		figure: "twist",
	},
];

export const FOOTER = "Got an app to build, or one that has to stay up? Tell me about it.";

const link = "rounded-sm text-stone-50 underline decoration-stone-500 underline-offset-4 transition-colors hover:decoration-white";

export const ABOUT: { title: string; description: string; heading: string; intro: string; paragraphs: ReactNode[]; work: string } = {
	title: "About · Atrin Hojjat",
	description: "I'm Atrin, a full-stack developer with 7 years of experience. Who I am, what I care about, and what I've built.",
	heading: "Hi, I'm Atrin!",
	intro: "I'm a full-stack developer, and I love making new products that make people's lives better.",
	paragraphs: [
		"If you have an idea for something new and easy to use, I'd like to help you build it and close the gap between you and the people it's for. New ideas excite me, and the best part is seeing them become part of someone's day.",
		"I work hard and I like working with different teams. I'm also the lead developer at Logo Diffusion, where I look after the web app, the backend, payments and hosting. For Infoflo I built six business tools on my own, and for Du Protect Solutions an app that puts a roadside stop on a video call.",
		"I keep learning, because a product needs both halves to be good: what people see and use, and everything underneath that keeps it running.",
		<>
			When nobody is asking, I build things like <ExternalLink href="https://nightsky.atrin.dev" className={link}>a star chart that teaches you the constellations</ExternalLink> and <ExternalLink href="https://github.com/deep-in-apeirophobia/what-was-that-about" className={link}>a desktop app that makes long recordings searchable</ExternalLink>. The small ones live in <Link href="/sidequests" className={link}>Sidequests</Link>.
		</>,
	],
	work: "What I've worked on",
};

export const CONTACT = {
	title: "Contact · Atrin Hojjat",
	description: `Write to me at ${PRIMARY_EMAIL}. I respond within a working day. ${AVAILABILITY}`,
	heading: "Get in touch",
	intro: "Tell me what you're building, what you need from me and when you need it. A rough idea is enough to start. I respond within a working day.",
};

export const SIDEQUESTS = {
	title: "Sidequests · Atrin Hojjat",
	description: "Small things I build on the side. All of them are live, and you can open them.",
	heading: "Sidequests",
	intro: "Small things I build on the side. If it's here, it's live and you can open it.",
};

/** What the blog says about itself until it has a description of its own in Leaflet. */
export const BLOG_DESCRIPTION = "Notes by Atrin, a full-stack developer.";
