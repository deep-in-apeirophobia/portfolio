import Figure, { type FigureKind } from '@/components/string-art/Figure'
import HeadingRule from '@/components/string-art/HeadingRule'

const SERVICES: { name: string, description: string, figure: FigureKind }[] = [
	{
		name: 'Scale & operate',
		description: 'Docker, Kubernetes, CI/CD, and monitoring with Grafana, Prometheus and ELK, so your app stays up when the traffic shows up.',
		figure: 'eye',
	},
	{
		name: 'Performance work',
		description: "Finding what's slow and fixing it: profiling, optimization, and lower-level rewrites where they pay off.",
		figure: 'parabola',
	},
	{
		name: 'Build from scratch',
		description: 'New web apps end to end: React and Next.js frontends, Django, FastAPI or Go backends, payments, and real-time chat and video.',
		figure: 'cardioid',
	},
	{
		name: 'Frontend polish',
		description: 'Interfaces with the detail and motion that make people want to keep using your product.',
		figure: 'twist',
	},
]

/**
 * What Atrin can be hired for, one row per service with a strung figure at the
 * right edge. Only the threads animate; the text is there from first paint.
 */
export default function Services() {
	return (
		<section id="services" aria-labelledby="services-title" className="scroll-mt-8 pl-8 pt-24 pb-8 md:pl-20 2xl:pl-[150px] [font-family:var(--font-space-grotesk)]">
			<div className="flex items-center gap-6 md:gap-10">
				<h2 id="services-title" className="shrink-0 text-4xl">What I do</h2>
				<HeadingRule className="h-14 min-w-0 flex-1 md:h-20" />
			</div>
			<ul className="mt-10 max-w-6xl pr-8 md:pr-20 2xl:pr-0">
				{SERVICES.map(({ name, description, figure }) => (
					<li key={name} className="grid grid-cols-[minmax(min-content,1fr)_minmax(0,4rem)] items-center gap-x-6 gap-y-4 border-t border-neutral-800 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)_auto] md:gap-x-8 md:py-8 lg:gap-x-12">
						<h3 className="text-2xl">{name}</h3>
						<p className="col-span-2 max-md:max-w-[calc(100vw-4rem)] text-lg leading-relaxed text-neutral-300 text-pretty md:col-span-1">{description}</p>
						<Figure kind={figure} className="col-start-2 row-start-1 aspect-square w-full text-indigo-300 md:col-start-3 md:w-20 lg:w-28" />
					</li>
				))}
			</ul>
		</section>
	)
}
