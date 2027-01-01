import Link from "next/link";
import Threads from "@/components/string-art/Threads";
import { cornerEnvelope } from "@/components/string-art/geometry";

const THREADS = cornerEnvelope("br", 26);

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300";

/** The one filled action on an error page. */
export const primaryAction = `inline-flex min-h-12 items-center rounded-full bg-indigo-600 px-6 text-lg font-medium text-white transition-colors duration-200 ease-out hover:bg-indigo-500 active:bg-indigo-700 ${focus}`;

export type ErrorLink = { href: string; label: string };

type ErrorPageProps = {
	title: string;
	/** What happened, in a sentence or two. */
	children: React.ReactNode;
	/** The main way on. Without one, the first link takes its place. */
	action?: React.ReactNode;
	links: ErrorLink[];
};

/** The page a visitor gets instead of the one they asked for. The root layout still puts the menu above it. */
export default function ErrorPage({ title, children, action, links }: ErrorPageProps) {
	return (
		<main className="relative min-h-svh w-full overflow-hidden bg-stone-950 px-6 pb-28 pt-36 text-stone-300 md:px-20 md:pt-44">
			<svg aria-hidden="true" className="absolute bottom-0 right-0 h-[45svh] w-[85%] md:h-[70svh] md:w-[55%]">
				<g className="stroke-indigo-300/25" strokeWidth="1" fill="none">
					<Threads threads={THREADS} draw="load" />
				</g>
			</svg>
			<div className="relative">
				<h1 className="text-balance text-6xl text-stone-50 md:text-7xl [font-family:var(--font-marck-script)]">{title}</h1>
				<div className="mt-5 max-w-xl text-pretty text-xl text-stone-400 [font-family:var(--font-atma)]">{children}</div>
				<div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 [font-family:var(--font-space-grotesk)]">
					{action}
					{links.map(({ href, label }, i) => (
						<Link
							key={href}
							href={href}
							className={
								!action && i === 0
									? primaryAction
									: `rounded-sm py-2 text-lg text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 transition-colors hover:text-indigo-200 ${focus}`
							}
						>
							{label}
						</Link>
					))}
				</div>
			</div>
		</main>
	);
}
