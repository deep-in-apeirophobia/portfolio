import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

const VARIANTS = {
	primary: "bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-stone-800 disabled:text-stone-500",
	secondary: "border border-stone-700 text-stone-200 hover:border-stone-500 hover:bg-stone-900 disabled:border-stone-800 disabled:text-stone-600",
	quiet: "px-2 text-stone-400 hover:text-stone-100 disabled:text-stone-600",
};

export function Button({ variant = "secondary", className, ...props }: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
	return (
		<button
			type="button"
			className={twMerge(
				"rounded-full px-4 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400",
				VARIANTS[variant],
				className,
			)}
			{...props}
		/>
	);
}
