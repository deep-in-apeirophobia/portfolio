import type { Metadata } from "next";
import { Editor } from "./Editor";

export const metadata: Metadata = {
	title: "Write · Atrin Hojjat",
	robots: { index: false, follow: false },
};

/** A private editor for the blog. Not linked anywhere; only the blog's account can publish. */
export default function WritePage() {
	return (
		<main className="mx-auto w-full max-w-3xl px-6 pb-28 pt-36 md:pt-44 [font-family:var(--font-space-grotesk)]">
			<Editor />
		</main>
	);
}
