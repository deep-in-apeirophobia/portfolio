import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

type ChipProps<T extends ElementType> = {
	as?: T,
	children?: ReactNode,
	className?: string,
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children" | "className">

/** A small pill: a tag, or a link when `as` is "a", with room around it for a finger. */
export default function Chip<T extends ElementType = "div">({ as, children, className, ...props }: ChipProps<T>) {
	const Tag: ElementType = as ?? "div"
	return (
		<Tag className={twMerge("text-xs px-3 py-1 bg-indigo-600/40 text-white inline rounded-full", as === "a" && "relative after:absolute after:-inset-y-1 after:inset-x-0", className)} {...props}>
			{children}
		</Tag>
	)
}
