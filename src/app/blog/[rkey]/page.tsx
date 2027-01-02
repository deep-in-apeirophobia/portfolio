import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import Chip from "@/components/chip";
import PageMain from "@/components/PageMain";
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
import { SHARE_IMAGE } from "@/lib/metadata";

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
	const description = postSummary(record) || `A post on ${publication.name}, by Atrin.`;
	const images = [cover ? `${SITE_URL}${mediaUrl(cover)}` : SHARE_IMAGE];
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
			images,
		},
		twitter: { card: "summary_large_image", title: record.title, description, images },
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
		<PageMain
			before={
				<Link href={BLOG_PATH} className="mb-4 inline-block rounded-sm py-2.5 text-sm text-stone-400 transition-colors hover:text-stone-100">
					← {publication.name}
				</Link>
			}
			title={record.title}
			titleClass="max-w-176! text-[min(2.25rem,13vw)] font-bold leading-tight md:text-5xl md:leading-none"
			intro={
				<>
					{record.description && <p className="mb-6 text-xl leading-relaxed text-stone-400">{record.description}</p>}
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-stone-400">
						<time dateTime={record.publishedAt}>{formatDate(record.publishedAt)}</time>
						{updated && <span>updated {updated}</span>}
						{record.tags?.map((tag) => <Chip key={tag}>{tag}</Chip>)}
					</div>
				</>
			}
		>
			{/* standard.site verification: ties this page back to its record. React hoists it into <head>. */}
			<link rel="site.standard.document" href={post.uri} />

			<article className="box-content max-w-176 px-(--gutter)">
				{cover && (
					// eslint-disable-next-line @next/next/no-img-element -- blob served through /blog/media
					<img src={mediaUrl(cover)} alt="" className="mt-10 w-full rounded-lg" />
				)}

				<div className="mt-12 text-lg leading-relaxed wrap-break-word">
					{isLeafletContent(record.content) ? (
						<LeafletContent content={record.content} signal={await blogDeadline()} />
					) : record.textContent ? (
						record.textContent.split(/\n{2,}/).map((para, i) => (
							<p key={i} className="my-4 whitespace-pre-wrap">
								{para}
							</p>
						))
					) : (
						<p className="text-stone-400">This post uses a format the site can&apos;t display yet.</p>
					)}
				</div>

				<footer className="mt-20 flex flex-wrap items-center justify-between gap-x-6 border-t border-stone-800 pt-4 text-sm">
					<Link href={BLOG_PATH} className="rounded-sm py-2.5 text-stone-400 transition-colors hover:text-stone-100">
						← All posts
					</Link>
					<div className="flex flex-wrap gap-x-6">
						{discussion && (
							<a
								href={discussion}
								target="_blank"
								rel="noopener noreferrer"
								className="rounded-sm py-2.5 text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 hover:text-indigo-200"
							>
								Discuss on Bluesky
							</a>
						)}
						<a href={SUBSCRIBE_URL} className="rounded-sm py-2.5 text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 hover:text-indigo-200">
							Subscribe
						</a>
					</div>
				</footer>
			</article>
		</PageMain>
	);
}
