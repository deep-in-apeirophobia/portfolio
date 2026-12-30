import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { listPosts, postUrl } from "./data";
import { BLOG_TIMEOUT_MS } from "./deadline";
import { postSummary } from "./summary";

export type PostPreview = {
	href: string;
	title: string;
	/** "" when the post has no words to show. */
	summary: string;
	publishedAt: string;
};

const MAX_POSTS = 6;

/**
 * The newest posts, for statically rendered pages that mention the blog but
 * don't depend on it.
 *
 * When the blog source is down, a build gets no posts rather than failing. A
 * running server throws instead: a page that fails to regenerate keeps being
 * served as it was, with the posts it already has, and Next tries again later.
 * So only call this from a prerendered page.
 */
export async function latestPosts(): Promise<PostPreview[]> {
	try {
		return (await listPosts({ signal: AbortSignal.timeout(BLOG_TIMEOUT_MS) })).slice(0, MAX_POSTS).map((post) => ({
			href: postUrl(post),
			title: post.record.title.trim() || "Untitled",
			summary: postSummary(post.record),
			publishedAt: post.record.publishedAt,
		}));
	} catch (err) {
		const refreshing = process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD;
		if (refreshing) throw err;
		console.warn("Could not load the latest posts:", err);
		return [];
	}
}
