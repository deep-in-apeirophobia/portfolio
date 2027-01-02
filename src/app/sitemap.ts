import type { MetadataRoute } from "next";
import { BLOG_PATH, SITE_URL, listPosts, postUrl } from "@/lib/blog/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const pages = ["", "/about", "/contact-me", "/sidequests", BLOG_PATH].map((path) => ({ url: `${SITE_URL}${path}` }));
	// Without the blog's source the pages are still worth listing.
	const posts = await listPosts({ signal: AbortSignal.timeout(5000) }).catch((err) => {
		console.warn("No posts in the sitemap:", err);
		return [];
	});
	return [
		...pages,
		...posts.map((post) => ({
			url: `${SITE_URL}${postUrl(post)}`,
			lastModified: new Date(post.record.updatedAt && !Number.isNaN(Date.parse(post.record.updatedAt)) ? post.record.updatedAt : post.record.publishedAt),
		})),
	];
}
