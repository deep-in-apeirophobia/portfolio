import type { ReactNode } from "react";

/** A small label, such as a post's tag. Not for things that can be clicked. */
export default function Chip({ children }: { children: ReactNode }) {
	return <span className="rounded-full border border-stone-700 px-3 py-0.5 font-sans text-sm text-stone-300">{children}</span>;
}
