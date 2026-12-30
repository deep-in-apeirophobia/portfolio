"use client";

import { useState } from "react";
import { twMerge } from "tailwind-merge";

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
	const [copied, setCopied] = useState(false);

	return (
		<button
			type="button"
			onClick={async () => {
				try {
					await navigator.clipboard.writeText(text);
					setCopied(true);
					setTimeout(() => setCopied(false), 1500);
				} catch {
					// Clipboard access can be denied (insecure context, permissions); nothing useful to show.
				}
			}}
			className={twMerge("rounded-sm px-2 py-0.5 text-stone-400 transition-colors hover:bg-stone-800 hover:text-stone-100", className)}
		>
			{/* The button changes its own words, so a screen reader is told when it has worked. */}
			<span aria-live="polite">{copied ? "Copied" : label}</span>
		</button>
	);
}
