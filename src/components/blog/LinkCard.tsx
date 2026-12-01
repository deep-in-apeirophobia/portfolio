import type { ReactNode } from "react";
import { hostname } from "./links";

/** A bordered card linking out: website embeds, other standard.site posts. */
export function LinkCard({
	href,
	title,
	description,
	image,
}: {
	href: string;
	title?: string;
	description?: string;
	image?: ReactNode;
}) {
	const external = /^https?:/.test(href);
	return (
		<a
			href={href}
			{...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
			className="group/link my-6 flex overflow-hidden rounded-lg border border-stone-800 bg-stone-900/60 transition-colors hover:border-indigo-500/50 hover:bg-stone-900"
		>
			{image}
			<span className="flex min-w-0 flex-col justify-center gap-1 px-5 py-4">
				<span className="truncate font-medium text-stone-100 group-hover/link:text-indigo-200">{title || hostname(href)}</span>
				{description && <span className="line-clamp-2 text-base text-stone-400">{description}</span>}
				{external && <span className="truncate font-mono text-xs text-stone-500">{hostname(href)}</span>}
			</span>
		</a>
	);
}
