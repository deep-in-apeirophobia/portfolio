import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import Chip from "@/components/chip";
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
		description: publication.description || "Notes and scratch posts by Atrin Hojjat.",
		path: BLOG_PATH,
	});
	return { ...page, alternates: { ...page.alternates, types: { "application/rss+xml": `${SITE_URL}${BLOG_PATH}/rss.xml` } } };
}

export default async function BlogIndex() {
	const [publication, posts] = await load();

	return (
		<main className="mx-auto w-full max-w-3xl px-6 pb-28 pt-36 md:pt-44">
			<header className="mb-16 wrap-anywhere md:mb-20">
				<h1 className="text-6xl text-stone-50 md:text-7xl [font-family:var(--font-marck-script)]">{publication.name}</h1>
				{publication.description && (
					<p className="mt-5 max-w-xl text-xl text-stone-400 [font-family:var(--font-atma)]">{publication.description}</p>
				)}
				<nav className="mt-6 flex gap-6 text-sm [font-family:var(--font-space-grotesk)]">
					<a
						href={SUBSCRIBE_URL}
						className="relative text-indigo-300 underline decoration-indigo-300/40 after:absolute after:-inset-3 underline-offset-4 hover:text-indigo-200"
					>
						Subscribe
					</a>
					<a href={`${BLOG_PATH}/rss.xml`} className="relative text-stone-400 after:absolute after:-inset-3 transition-colors hover:text-stone-100">
						RSS
					</a>
				</nav>
			</header>

			{posts.length === 0 ? (
				<p className="text-stone-400 [font-family:var(--font-space-grotesk)]">Nothing posted yet.</p>
			) : (
				<ol className="flex flex-col [font-family:var(--font-space-grotesk)]">
					{posts.map((post) => (
						<li key={post.uri} className="border-t border-stone-800/80 last:border-b">
							<Link
								href={postUrl(post)}
								className="group grid gap-x-8 gap-y-2 py-7 md:grid-cols-[7.5rem_1fr] focus-visible:bg-stone-900/60 focus-visible:outline-2 focus-visible:outline-indigo-300"
							>
								<time dateTime={post.record.publishedAt} className="pt-1.5 font-mono text-xs tabular-nums text-stone-400">
									{formatDate(post.record.publishedAt)}
								</time>
								<div className="min-w-0 wrap-anywhere">
									<h2 className="text-2xl font-bold text-stone-100 transition-colors group-hover:text-indigo-200 md:text-3xl">
										{post.record.title}
									</h2>
									{post.record.description && <p className="mt-2 text-stone-400">{post.record.description}</p>}
									{post.record.tags && post.record.tags.length > 0 && (
										<div className="mt-4 flex flex-wrap gap-2">
											{post.record.tags.map((tag) => (
												<Chip key={tag} as="span">
													{tag}
												</Chip>
											))}
										</div>
									)}
								</div>
							</Link>
						</li>
					))}
				</ol>
			)}
		</main>
	);
}
