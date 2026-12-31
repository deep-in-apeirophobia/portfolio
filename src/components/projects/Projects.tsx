import HeadingRule from '@/components/string-art/HeadingRule'
import { ALSO_WORKED_ON, PROJECTS } from '@/lib/projects'
import ProjectIndex from './ProjectIndex'

/**
 * The projects section of the home page: the featured projects as an index,
 * then a short list of other work without pictures.
 */
export default function Projects() {
	return (
		<section id="projects" aria-labelledby="projects-title" className="scroll-mt-8 text-stone-50 [font-family:var(--font-space-grotesk)]">
			<ProjectIndex
				projects={PROJECTS}
				heading={
					// The same heading row as the services section: the rule runs to the edge of the page.
					<div className="-mr-8 flex items-center gap-6 md:-mr-20 md:gap-10 2xl:-mr-[150px]">
						<h2 id="projects-title" tabIndex={-1} className="outline-none shrink-0 text-4xl">Projects</h2>
						<HeadingRule className="h-14 min-w-0 flex-1 md:h-20" />
					</div>
				}
			/>

			{ALSO_WORKED_ON.length > 0 && (
				<div className="px-8 pb-24 md:px-20 2xl:px-[150px]">
					<h3 className="text-sm text-stone-400">Also worked on</h3>
					<ul className="mt-3 max-w-3xl space-y-2">
						{ALSO_WORKED_ON.map(work => (
							<li key={work.name} className="text-stone-300 text-pretty">
								{work.link ? (
									<a
										href={work.link}
										target="_blank"
										rel="noopener noreferrer"
										className="rounded-sm text-stone-100 underline decoration-stone-600 underline-offset-4 hover:decoration-stone-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300"
									>
										{work.name}<span className="sr-only"> (opens in a new tab)</span>
									</a>
								) : (
									<span className="text-stone-100">{work.name}</span>
								)}
								{' '}<span className="text-stone-400">{work.description}</span>
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	)
}
