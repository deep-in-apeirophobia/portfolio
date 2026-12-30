import type { Metadata } from "next";
import { Suspense } from "react";
import SidequestRow from "@/components/sidequests/SidequestRow";
import { SITE_URL } from "@/lib/blog/data";
import { listSidequests } from "@/lib/sidequests/data";

// The list depends on what is reachable now, so it's never built ahead of time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Sidequests · Atrin Hojjat",
	description: "Small things Atrin Hojjat builds on the side, all live and open to try.",
	alternates: { canonical: `${SITE_URL}/sidequests` },
};

export default function SidequestsPage() {
	return (
		<main className="min-h-screen w-full bg-stone-950 pb-28 pt-36 text-stone-300 md:pt-44">
			<header className="mb-12 px-6 md:mb-16 md:px-20">
				<h1 className="text-6xl text-stone-50 md:text-7xl [font-family:var(--font-marck-script)]">Sidequests</h1>
				<p className="mt-5 max-w-xl text-xl text-stone-400 [font-family:var(--font-atma)]">
					Small things I build on the side. If it&apos;s here, it&apos;s live and you can open it.
				</p>
			</header>
			<Suspense fallback={<Note>Checking what&apos;s live…</Note>}>
				<Sidequests />
			</Suspense>
		</main>
	);
}

async function Sidequests() {
	const { items, complete } = await listSidequests();
	if (items.length > 0) return <SidequestRow items={items} />;
	return complete ? (
		<Note>Nothing is public right now.</Note>
	) : (
		<Note>I couldn&apos;t check what&apos;s live just now. Try again in a few minutes.</Note>
	);
}

function Note({ children }: { children: React.ReactNode }) {
	return <p className="px-6 text-stone-400 md:px-20 [font-family:var(--font-space-grotesk)]">{children}</p>;
}
