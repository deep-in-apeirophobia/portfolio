import type { ComponentProps } from "react"

/** A link to another site. They all open in a new tab, and say so to screen readers. */
export default function ExternalLink({ children, rel, ...props }: ComponentProps<"a">) {
	return (
		<a target="_blank" rel={`noopener noreferrer${rel ? ` ${rel}` : ""}`} {...props}>
			{children}<span className="sr-only"> (opens in a new tab)</span>
		</a>
	)
}
