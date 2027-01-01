import Link from 'next/link'
import ExternalLink from '@/components/ExternalLink'
import HeadingRule from '@/components/string-art/HeadingRule'
import { ALSO_WORKED_ON, PROJECTS } from '@/content/projects'
import ProjectIndex from './ProjectIndex'

/**
 * The projects section of the home page: the featured projects as an index,
 * then a short list of other work without pictures.
 */
export default function Projects() {
	return (
		<section id="projects" aria-labelledby="projects-title" className="scroll-mt-8 text-stone-50">
			<ProjectIndex
				projects={PROJECTS}
				heading={
					// The same heading row as the services section: the rule runs to the edge of the page.
					<div className="-mr-(--gutter) flex items-center gap-6 md:gap-10">
						<h2 id="projects-title" tabIndex={-1} className="shrink-0 text-section">Projects</h2>
						<HeadingRule className="h-14 min-w-0 flex-1 md:h-20" />
					</div>
				}
			/>

			{ALSO_WORKED_ON.length > 0 && (
				<div className="px-(--gutter) pb-12">
					<h3 className="text-lead text-stone-300">Also worked on</h3>
					<ul className="mt-4 grid gap-x-10 gap-y-6 border-t border-stone-800 pt-4 md:grid-cols-2 lg:grid-cols-3">
						{ALSO_WORKED_ON.map(work => (
							<li key={work.name} className="text-stone-300 text-pretty">
								{work.link ? (
									<ExternalLink
										href={work.link}
										className="inline-block rounded-sm py-1.5 text-stone-100 underline decoration-stone-600 underline-offset-4 hover:decoration-stone-300"
									>
										{work.name}
									</ExternalLink>
								) : (
									<span className="inline-block py-1.5 text-stone-100">{work.name}</span>
								)}
								<span className="mt-1 block text-stone-400">{work.description}</span>
							</li>
						))}
					</ul>
					<p className="mt-6">
						<Link href="/sidequests" className="inline-block rounded-sm py-2.5 text-stone-300 underline decoration-stone-600 underline-offset-4 hover:decoration-stone-300">More small things in Sidequests</Link>
					</p>
				</div>
			)}
		</section>
	)
}
