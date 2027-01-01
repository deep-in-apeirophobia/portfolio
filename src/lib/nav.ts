/** The site's pages, in the order the menu lists them. */
export const PAGES = [
	{ href: "/", label: "Home" },
	{ href: "/contact-me", label: "Contact Me" },
	{ href: "/blog", label: "Blog" },
	{ href: "/sidequests", label: "Sidequests" },
	{ href: "/about", label: "About" },
];

/** For aria-current: the page itself, or the part of the site it belongs to, as a post does to the blog. */
export function current(pathname: string, href: string): "page" | "true" | undefined {
	if (pathname === href) return "page";
	return href !== "/" && pathname.startsWith(`${href}/`) ? "true" : undefined;
}
