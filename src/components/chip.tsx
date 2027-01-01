import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

/** Below 20rem there is only a phone with its text size turned up: long addresses may break there. */
const LARGE_TEXT = "max-[19.9rem]:wrap-anywhere max-[19.9rem]:max-w-full"

type ChipProps<T extends ElementType> = {
	as?: T,
	children?: ReactNode,
	className?: string,
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children" | "className">

/** A small pill: a tag, or a link when `as` is "a", with room around it for a finger. */
export default function Chip<T extends ElementType = "div">({ as, children, className, ...props }: ChipProps<T>) {
	const Tag: ElementType = as ?? "div"
	return (
		<Tag className={twMerge("text-xs px-3 py-1 bg-indigo-600/40 text-white inline rounded-full", LARGE_TEXT, as === "a" && "relative after:absolute after:-inset-y-1 after:inset-x-0", className)} {...props}>
			{children}
		</Tag>
	)
}
