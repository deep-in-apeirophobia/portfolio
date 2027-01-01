"use client";

import { useRef, useState } from "react";

export function CopyButton({ text }: { text: string }) {
	const [copied, setCopied] = useState(false);
	const reset = useRef(0);

	return (
		<button
			type="button"
			onClick={async () => {
				try {
					await navigator.clipboard.writeText(text);
					setCopied(true);
					clearTimeout(reset.current);
					reset.current = window.setTimeout(() => setCopied(false), 1500);
				} catch {
					// Clipboard access can be denied (insecure context, permissions); nothing useful to show.
				}
			}}
			className="rounded-sm px-2 py-0.5 text-stone-400 transition-colors hover:bg-stone-800 hover:text-stone-100 focus-visible:bg-stone-800 focus-visible:text-stone-100 focus-visible:outline-2 focus-visible:outline-indigo-300"
		>
			{copied ? "Copied" : "Copy"}
			<span role="status" className="sr-only">{copied ? "Copied" : ""}</span>
		</button>
	);
}
