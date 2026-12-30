import { twMerge } from "tailwind-merge";
import { PRIMARY_EMAIL } from "@/lib/contact";

type EmailButtonProps = {
	children?: React.ReactNode,
	className?: string,
}

export default function EmailButton({ children = "Email me", className }: EmailButtonProps) {
	return (
		<a
			href={`mailto:${PRIMARY_EMAIL}`}
			className={twMerge(
				"inline-flex min-h-12 max-w-full flex-wrap items-center gap-x-3 rounded-3xl bg-indigo-600 px-[min(1.5rem,6vw)] py-2 text-lg font-medium text-white",
				"transition-colors duration-200 ease-out hover:bg-indigo-700",
				className,
			)}
		>
			{children}{" "}
			<span className="min-w-0 text-sm font-normal text-indigo-100 wrap-anywhere">{PRIMARY_EMAIL}</span>
		</a>
	)
}
