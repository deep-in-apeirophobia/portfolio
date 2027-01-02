import Figure from '@/components/string-art/Figure'
import HeadingRule from '@/components/string-art/HeadingRule'
import { SERVICES } from '@/content/site'

/**
 * What Atrin can be hired for, one row per service with a strung figure at the
 * right edge. Only the threads animate; the text is there from first paint.
 */
export default function Services() {
	return (
		<section id="services" aria-labelledby="services-title" className="scroll-mt-8 pl-(--gutter) pt-24 pb-8">
			<div className="flex items-center gap-6 md:gap-10">
				<h2 id="services-title" className="shrink-0 text-section">What I do</h2>
				<HeadingRule className="h-14 min-w-0 flex-1 md:h-20" />
			</div>
			<ul className="mt-10 mr-(--gutter)">
				{SERVICES.map(({ name, description, figure }) => (
					<li key={name} className="grid grid-cols-[minmax(0,1fr)_min(4rem,20vw)] items-center gap-x-[min(1.5rem,5vw)] gap-y-4 border-t border-neutral-800 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)_auto] md:gap-x-8 md:py-8 lg:gap-x-12">
						<h3 className="text-item wrap-break-word">{name}</h3>
						<p className="col-span-2 max-w-3xl text-lg leading-relaxed text-neutral-300 text-pretty md:col-span-1">{description}</p>
						<Figure kind={figure} className="col-start-2 row-start-1 aspect-square w-full text-indigo-300 md:col-start-3 md:w-20 lg:w-28" />
					</li>
				))}
			</ul>
		</section>
	)
}
