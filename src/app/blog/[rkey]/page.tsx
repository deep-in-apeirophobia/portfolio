import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import Chip from "@/components/chip";
import { LeafletContent } from "@/components/blog/LeafletContent";
import { safeHref } from "@/components/blog/links";
import {
	BLOG_PATH,
	SITE_URL,
	SUBSCRIBE_URL,
	formatDate,
	getPost,
	getPublication,
	isLeafletContent,
	mediaUrl,
	postUrl,
} from "@/lib/blog/data";
import { blogDeadline } from "@/lib/blog/deadline";
import { postSegment, rkeyFromSegment } from "@/lib/blog/slug";
import { postSummary } from "@/lib/blog/summary";

export const dynamic = "force-dynamic";

// The segment is "<slug>-<rkey>" or a bare rkey; only the rkey is used to find the post.
type Params = { params: Promise<{ rkey: string }> };

/** Params may arrive percent-encoded; compare decoded so an encoded canonical URL can't redirect to itself. */
function decodeSegment(segment: string): string {
	try {
		return decodeURIComponent(segment);
	} catch {
		return segment;
	}
}

// Shared by the metadata and the page.
const load = cache(async (segment: string) => {
	const signal = await blogDeadline();
	return Promise.all([getPost(rkeyFromSegment(segment), { signal }), getPublication({ signal })]);
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
	const { rkey: segment } = await params;
	const [post, publication] = await load(segment);
	if (!post) return { title: "Post not found · Atrin Hojjat", description: null, openGraph: null, twitter: null };
	const { record } = post;
	const cover = record.coverImage?.ref?.$link;
	const description = postSummary(record) || undefined;
	return {
		title: `${record.title} · ${publication.name}`,
		description,
		alternates: { canonical: `${SITE_URL}${postUrl(post)}` },
		openGraph: {
			type: "article",
			title: record.title,
			description,
			url: `${SITE_URL}${postUrl(post)}`,
			publishedTime: record.publishedAt,
			modifiedTime: record.updatedAt,
			tags: record.tags,
			images: cover ? [`${SITE_URL}${mediaUrl(cover)}`] : undefined,
		},
		twitter: {
			card: cover ? "summary_large_image" : "summary",
			title: record.title,
			description,
			images: cover ? [`${SITE_URL}${mediaUrl(cover)}`] : undefined,
		},
	};
}

export default async function PostPage({ params }: Params) {
	const { rkey: segment } = await params;
	const [post, publication] = await load(segment);
	if (!post) notFound();
	// Bare-rkey links and slugs from an old title move to the current URL.
	if (decodeSegment(segment) !== postSegment(post.rkey, post.record.title)) permanentRedirect(postUrl(post));

	const { record } = post;
	const cover = record.coverImage?.ref?.$link;
	const discussion = record.bskyPostRef?.uri ? safeHref(record.bskyPostRef.uri) : undefined;
	const updated =
		record.updatedAt && record.updatedAt.slice(0, 10) !== record.publishedAt.slice(0, 10) ? formatDate(record.updatedAt) : "";

	return (
		<main>
			<article className="mx-auto w-full max-w-176 px-6 pb-28 pt-36 md:pt-44">
				{/* standard.site verification: ties this page back to its record. React hoists it into <head>. */}
				<link rel="site.standard.document" href={post.uri} />

				<Link
					href={BLOG_PATH}
					className="relative text-sm text-stone-400 after:absolute after:-inset-3 transition-colors hover:text-stone-100 [font-family:var(--font-space-grotesk)]"
				>
					← {publication.name}
				</Link>

				<header className="mb-12 mt-8 wrap-anywhere">
					<h1 className="text-balance text-4xl font-bold leading-tight text-stone-50 md:text-5xl md:leading-none [font-family:var(--font-space-grotesk)]">
						{record.title}
					</h1>
					{record.description && (
						<p className="mt-4 text-xl leading-relaxed text-stone-400 [font-family:var(--font-space-grotesk)]">{record.description}</p>
					)}
					<div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-stone-400">
						<time dateTime={record.publishedAt}>{formatDate(record.publishedAt)}</time>
						{updated && <span>updated {updated}</span>}
						{record.tags?.map((tag) => (
							<Chip key={tag} as="span" className="font-sans">
								{tag}
							</Chip>
						))}
					</div>
					{cover && (
						// eslint-disable-next-line @next/next/no-img-element -- blob served through /blog/media
						<img src={mediaUrl(cover)} alt="" className="mt-10 w-full rounded-lg" />
					)}
				</header>

				<div className="wrap-break-word text-lg leading-relaxed [font-family:var(--font-space-grotesk)]">
					{isLeafletContent(record.content) ? (
						<LeafletContent content={record.content} signal={await blogDeadline()} />
					) : record.textContent ? (
						record.textContent.split(/\n{2,}/).map((para, i) => (
							<p key={i} className="my-4 whitespace-pre-wrap">
								{para}
							</p>
						))
					) : (
						<p className="text-stone-500">This post uses a format the site can&apos;t display yet.</p>
					)}
				</div>

				<footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-stone-800 pt-8 text-sm [font-family:var(--font-space-grotesk)]">
					<Link href={BLOG_PATH} className="relative text-stone-400 after:absolute after:-inset-3 transition-colors hover:text-stone-100">
						← All posts
					</Link>
					<div className="flex flex-wrap gap-6">
						{discussion && (
							<a
								href={discussion}
								target="_blank"
								rel="noopener noreferrer"
								className="relative text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 after:absolute after:-inset-y-3 after:inset-x-0 hover:text-indigo-200"
							>
								Discuss on Bluesky
							</a>
						)}
						<a
							href={SUBSCRIBE_URL}
							className="relative text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 after:absolute after:-inset-y-3 after:inset-x-0 hover:text-indigo-200"
						>
							Subscribe
						</a>
					</div>
				</footer>
			</article>
		</main>
	);
}
