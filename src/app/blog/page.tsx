import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import Chip from "@/components/chip";
import ExternalLink from "@/components/ExternalLink";
import PageMain from "@/components/PageMain";
import { BLOG_PATH, SITE_URL, SUBSCRIBE_URL, formatDate, getPublication, listPosts, postUrl } from "@/lib/blog/data";
import { pageMetadata } from "@/lib/metadata";
import { blogDeadline } from "@/lib/blog/deadline";

// Rendered per request from cached PDS reads (60s), so builds never depend on the PDS.
export const dynamic = "force-dynamic";

// Shared by the metadata and the page.
const load = cache(async () => {
	const signal = await blogDeadline();
	return Promise.all([getPublication({ signal }), listPosts({ signal })]);
});

export async function generateMetadata(): Promise<Metadata> {
	const [publication] = await load();
	const page = pageMetadata({
		title: `${publication.name} · Atrin Hojjat`,
		description: publication.description || "Notes by Atrin Hojjat, a full-stack developer.",
		path: BLOG_PATH,
	});
	return { ...page, alternates: { ...page.alternates, types: { "application/rss+xml": `${SITE_URL}${BLOG_PATH}/rss.xml` } } };
}

export default async function BlogIndex() {
	const [publication, posts] = await load();

	return (
		<PageMain
			title={publication.name}
			intro={
				<>
					{publication.description && <p>{publication.description}</p>}
					<p className="flex flex-wrap gap-x-7 text-base">
						{/* Leaflet hosts the form, and it asks for a Bluesky handle, not an email address. */}
						<ExternalLink href={SUBSCRIBE_URL} className="rounded-sm py-2.5 text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 hover:text-indigo-200">
							Subscribe with Bluesky
						</ExternalLink>
						<a href={`${BLOG_PATH}/rss.xml`} className="rounded-sm py-2.5 text-stone-400 transition-colors hover:text-stone-100">
							RSS
						</a>
					</p>
				</>
			}
		>
			<div className="mt-12 px-(--gutter)">
				{posts.length === 0 ? (
					<p className="text-stone-400">Nothing posted yet.</p>
				) : (
					<ol className="flex max-w-176 flex-col">
						{posts.map((post) => (
							<li key={post.uri} className="border-t border-stone-800 last:border-b">
								<Link href={postUrl(post)} className="group grid gap-x-8 gap-y-2 rounded-sm py-7 md:grid-cols-[7.5rem_1fr]">
									<time dateTime={post.record.publishedAt} className="pt-1.5 text-sm tabular-nums text-stone-400">
										{formatDate(post.record.publishedAt)}
									</time>
									<div className="min-w-0 wrap-anywhere">
										<h2 className="text-item text-stone-100 transition-colors group-hover:text-indigo-200">{post.record.title}</h2>
										{post.record.description && <p className="mt-2 text-stone-400">{post.record.description}</p>}
										{post.record.tags && post.record.tags.length > 0 && (
											<div className="mt-4 flex flex-wrap gap-2">
												{post.record.tags.map((tag) => <Chip key={tag}>{tag}</Chip>)}
											</div>
										)}
									</div>
								</Link>
							</li>
						))}
					</ol>
				)}
			</div>
		</PageMain>
	);
}
