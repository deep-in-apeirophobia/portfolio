import type { Metadata } from "next";
import ErrorPage from "@/components/errors/ErrorPage";

export const metadata: Metadata = {
	title: "Page not found · Atrin Hojjat",
	description: null,
	openGraph: null,
	twitter: null,
};

export default function NotFound() {
	return (
		<ErrorPage
			title="Page not found"
			links={[
				{ href: "/", label: "Home" },
				{ href: "/blog", label: "Blog" },
			]}
		>
			<p>There&apos;s no page at this address. It may have moved, or the link may have a typo.</p>
		</ErrorPage>
	);
}
