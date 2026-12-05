import type { Metadata } from "next";
import { Editor } from "./Editor";
// The preview action (./actions) returns server-rendered posts, and code blocks in them use this
// client component. Turbopack only lists client components a page's own server tree imports in
// the page's client manifest, so without this import a preview with a code block crashes.
import "@/components/blog/CopyButton";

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
