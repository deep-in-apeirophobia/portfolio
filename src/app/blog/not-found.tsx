import ErrorPage from "@/components/errors/ErrorPage";

export default function PostNotFound() {
	return (
		<ErrorPage
			title="Post not found"
			links={[
				{ href: "/blog", label: "All posts" },
				{ href: "/", label: "Home" },
			]}
		>
			<p>There&apos;s no post at this address. It may have been taken down, or part of the link may be missing.</p>
		</ErrorPage>
	);
}
