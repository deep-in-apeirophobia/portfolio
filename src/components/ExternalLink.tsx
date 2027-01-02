import type { ComponentProps } from "react"

/** A link to another site. They all open in a new tab, and say so. */
export default function ExternalLink({ children, rel, ...props }: ComponentProps<"a">) {
	return (
		<a target="_blank" rel={`noopener noreferrer${rel ? ` ${rel}` : ""}`} {...props}>
			{children}<span aria-hidden="true" className="whitespace-nowrap">&nbsp;↗</span><span className="sr-only"> (opens in a new tab)</span>
		</a>
	)
}
