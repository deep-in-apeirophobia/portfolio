import type { Metadata } from "next";
import { Suspense } from "react";
import PageMain from "@/components/PageMain";
import SidequestRow from "@/components/sidequests/SidequestRow";
import { pageMetadata } from "@/lib/metadata";
import { knownSidequests, listSidequests, type Sidequests } from "@/lib/sidequests/data";

// The list depends on what is reachable now, so it's never built ahead of time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
	title: "Sidequests · Atrin Hojjat",
	description: "Small things Atrin Hojjat builds on the side, all live and open to try.",
	path: "/sidequests",
});

export default function SidequestsPage() {
	// A streamed list needs scripts to move into place, so it's only streamed when there is something to wait for.
	const known = knownSidequests();
	return (
		<PageMain title="Sidequests" intro={<p>Small things I build on the side. If it&apos;s here, it&apos;s live and you can open it.</p>}>
			<div className="mt-12 md:mt-16">
				{known ? (
					<List items={known.items} complete={known.complete} />
				) : (
					<Suspense
						fallback={
							// As tall as a card, so the footer doesn't jump when the list arrives.
							<div className="min-h-[30rem]">
								<Note>
									Checking what&apos;s live…
									<noscript> Reload the page in a few seconds to see the list.</noscript>
								</Note>
							</div>
						}
					>
						<Checked />
					</Suspense>
				)}
			</div>
		</PageMain>
	);
}

async function Checked() {
	const { items, complete } = await listSidequests();
	return <List items={items} complete={complete} />;
}

function List({ items, complete }: Sidequests) {
	if (items.length > 0) return <SidequestRow items={items} />;
	return complete ? (
		<Note>Nothing is public right now.</Note>
	) : (
		<Note>I couldn&apos;t check what&apos;s live just now. Try again in a few minutes.</Note>
	);
}

function Note({ children }: { children: React.ReactNode }) {
	return <p className="px-(--gutter) text-stone-400">{children}</p>;
}
