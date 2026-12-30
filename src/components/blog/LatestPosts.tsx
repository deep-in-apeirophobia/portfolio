import { BLOG_PATH, formatDate } from "@/lib/blog/data";
import { latestPosts } from "@/lib/blog/latest";
import PostCarousel from "./PostCarousel";

/** A quiet row of the newest posts. Renders nothing when there are none to show. */
export default async function LatestPosts() {
	const posts = await latestPosts();
	if (posts.length === 0) return null;
	return (
		<PostCarousel
			allHref={BLOG_PATH}
			posts={posts.map(({ publishedAt, ...post }) => ({ ...post, publishedAt, date: formatDate(publishedAt) }))}
		/>
	);
}
