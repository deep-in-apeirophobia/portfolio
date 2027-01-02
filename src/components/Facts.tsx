import { FACTS } from "@/content/site"

/** What someone hiring wants to know first. */
export default function Facts({ className = "" }: { className?: string }) {
	return (
		<dl className={`border-t border-stone-800 pt-4 ${className}`}>
			{FACTS.map(({ label, text }) => (
				// Beside its label where there is room, otherwise under it. (Media queries in rem count the browser's text size too.)
				<div key={label} className="gap-x-6 py-2 min-[24rem]:flex">
					<dt className="shrink-0 text-stone-400 min-[24rem]:w-26">{label}</dt>
					<dd className="min-w-0 text-stone-100 text-pretty">{text}</dd>
				</div>
			))}
		</dl>
	)
}
