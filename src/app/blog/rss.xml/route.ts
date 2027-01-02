import { BLOG_PATH, SITE_URL, getPublication, listPosts, postUrl } from "@/lib/blog/data";
import { blogDeadline } from "@/lib/blog/deadline";
import { BLOG_DESCRIPTION } from "@/content/site";

export const dynamic = "force-dynamic";

function escape(text: string): string {
	return text.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

export async function GET() {
	const signal = await blogDeadline();
	const [publication, posts] = await Promise.all([getPublication({ signal }), listPosts({ signal })]);

	const items = posts
		.map((post) => {
			const link = `${SITE_URL}${postUrl(post)}`;
			return `    <item>
      <title>${escape(post.record.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(post.record.publishedAt).toUTCString()}</pubDate>${
				post.record.description ? `\n      <description>${escape(post.record.description)}</description>` : ""
			}${(post.record.tags ?? []).map((t) => `\n      <category>${escape(t)}</category>`).join("")}
    </item>`;
		})
		.join("\n");

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(publication.name)}</title>
    <link>${SITE_URL}${BLOG_PATH}</link>
    <description>${escape(publication.description || BLOG_DESCRIPTION)}</description>
    <atom:link href="${SITE_URL}${BLOG_PATH}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

	return new Response(xml, {
		headers: {
			"Content-Type": "application/rss+xml; charset=utf-8",
			"Cache-Control": "public, max-age=300",
		},
	});
}
