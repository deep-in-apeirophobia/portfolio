"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { twMerge } from "tailwind-merge";

const never = () => () => {};

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
	const [result, setResult] = useState("");
	const reset = useRef(0);
	// Browsers only offer the clipboard to scripts on a secure page. Without either, there is no button, only its space.
	const possible = useSyncExternalStore(never, () => Boolean(navigator.clipboard), () => false);

	return (
		<button
			type="button"
			onClick={async () => {
				// The visitor can refuse, or the browser can.
				const said = await navigator.clipboard.writeText(text).then(() => "Copied", () => "Couldn't copy");
				setResult(said);
				clearTimeout(reset.current);
				reset.current = window.setTimeout(() => setResult(""), 2500);
			}}
			className={twMerge("rounded-sm px-2 py-0.5 text-stone-400 transition-colors hover:bg-stone-800 hover:text-stone-100", possible ? "" : "invisible", className)}
		>
			{result || label}
			{/* Said once, and not again when the button gets its own words back. */}
			<span role="status" className="sr-only">{result}</span>
		</button>
	);
}
