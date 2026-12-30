import { Suspense, type ReactNode } from "react";
import { read } from "@/lib/atproto";
import { formatDate } from "@/lib/blog/data";
import { safeHref } from "./links";

type PostView = {
	uri: string;
	author: { did: string; handle: string; displayName?: string; avatar?: string };
	record: { text?: string; createdAt?: string };
	likeCount?: number;
	replyCount?: number;
	repostCount?: number;
};

async function fetchPost(uri: string, signal: AbortSignal): Promise<PostView | undefined> {
	try {
		const url = new URL("https://public.api.bsky.app/xrpc/app.bsky.feed.getPosts");
		url.searchParams.set("uris", uri);
		return await read(url, { next: { revalidate: 3600 } }, signal, async (res) => {
			if (!res.ok) return undefined;
			const { posts } = (await res.json()) as { posts: PostView[] };
			return posts[0];
		});
	} catch {
		return undefined;
	}
}

/**
 * An embedded Bluesky post. Shows a plain link while it loads, so a slow
 * AppView doesn't hold up the page, and keeps the link if the post can't be found.
 */
export function BskyPostBlock({ uri, signal }: { uri: string; signal: AbortSignal }) {
	const link = <PostLink href={safeHref(uri)} />;
	return (
		<Suspense fallback={link}>
			<PostCard uri={uri} signal={signal} fallback={link} />
		</Suspense>
	);
}

function PostLink({ href }: { href: string | undefined }) {
	return (
		<p className="my-6">
			<a href={href} target="_blank" rel="noopener noreferrer" className="text-indigo-300 underline underline-offset-4">
				View post on Bluesky
			</a>
		</p>
	);
}

async function PostCard({ uri, signal, fallback }: { uri: string; signal: AbortSignal; fallback: ReactNode }) {
	const post = await fetchPost(uri, signal);
	if (!post) return fallback;

	const { author, record } = post;
	const created = record.createdAt ? formatDate(record.createdAt) : "";
	return (
		<a
			href={safeHref(uri)}
			target="_blank"
			rel="noopener noreferrer"
			className="my-6 block rounded-lg border border-stone-800 bg-stone-900/60 p-4 transition-colors hover:border-indigo-500/50 hover:bg-stone-900"
		>
			<div className="flex items-center gap-3">
				{author.avatar && (
					// eslint-disable-next-line @next/next/no-img-element -- remote avatar from the Bluesky CDN
					<img src={author.avatar} alt="" width={36} height={36} className="h-9 w-9 rounded-full" />
				)}
				<div className="min-w-0 leading-tight">
					<div className="truncate font-medium text-stone-100">{author.displayName || author.handle}</div>
					<div className="truncate text-sm text-stone-400">@{author.handle}</div>
				</div>
				<svg viewBox="0 0 600 530" aria-hidden className="ml-auto h-4 w-4 shrink-0 fill-stone-500">
					<path d="m135.72 44.03c66.5 49.92 138.02 151.14 164.28 205.46 26.26-54.32 97.78-155.54 164.28-205.46 47.98-36.02 125.72-63.89 125.72 24.8 0 17.71-10.16 148.79-16.11 170.07-20.7 73.98-96.12 92.85-163.22 81.43 117.29 19.96 147.13 86.09 82.69 152.22-122.37 125.57-175.88-31.51-189.6-71.76-2.51-7.38-3.69-10.83-3.71-7.9-.02-2.94-1.2.52-3.71 7.9-13.71 40.25-67.22 197.33-189.6 71.76-64.44-66.13-34.6-132.26 82.69-152.22-67.1 11.42-142.53-7.45-163.22-81.43-5.95-21.28-16.11-152.36-16.11-170.07 0-88.69 77.74-60.82 125.72-24.8z" />
				</svg>
			</div>
			{record.text && <p className="mt-3 whitespace-pre-wrap text-stone-200">{record.text}</p>}
			{created && <p className="mt-3 text-xs text-stone-500">{created}</p>}
		</a>
	);
}
