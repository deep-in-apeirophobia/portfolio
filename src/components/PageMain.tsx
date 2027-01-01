import type { ReactNode } from "react"
import HeroLoom from "./string-art/HeroLoom"

type PageMainProps = {
	title: ReactNode,
	/** How the title is set. */
	titleClass?: string,
	/** Above the title, such as a link back or a picture. */
	before?: ReactNode,
	/** One or two sentences under the title, in the lead size. */
	intro?: ReactNode,
	children?: ReactNode,
}

/**
 * The frame of every page but the home page: the hero's threads in the far
 * corner, the title on the shared left margin, then the page. Children bring
 * their own side margins (`px-(--gutter)`), so a row can run to the edge.
 */
export default function PageMain({ title, titleClass = "text-title", before, intro, children }: PageMainProps) {
	return (
		<main className="relative isolate grow pb-20 pt-36 text-stone-300 md:pt-44">
			<div className="absolute inset-x-0 top-0 -z-10 h-[min(44rem,100svh)] mask-b-from-60%">
				<HeroLoom quiet />
			</div>
			<header className="px-(--gutter)">
				{before}
				<h1 className={`max-w-5xl text-stone-50 text-balance wrap-anywhere ${titleClass}`}>{title}</h1>
				{intro && <div className="mt-6 max-w-2xl text-lead text-balance wrap-anywhere">{intro}</div>}
			</header>
			{children}
		</main>
	)
}
