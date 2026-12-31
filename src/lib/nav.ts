/** The site's pages, in the order the header and the footer list them. The name links home. */
export const PAGES = [
	{ href: "/#projects", label: "Projects" },
	{ href: "/sidequests", label: "Sidequests" },
	{ href: "/blog", label: "Blog" },
	{ href: "/about", label: "About" },
	{ href: "/contact-me", label: "Contact" },
];

/** For aria-current: the page itself, or the part of the site it belongs to, as a post does to the blog. */
export function current(pathname: string, href: string): "page" | "true" | undefined {
	if (pathname === href) return "page";
	return pathname.startsWith(`${href}/`) ? "true" : undefined;
}
