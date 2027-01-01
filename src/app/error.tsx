"use client";

import SegmentError from "@/components/errors/SegmentError";

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
	return (
		<SegmentError
			error={error}
			retry={retry}
			title="This page isn't loading"
			links={[
				{ href: "/", label: "Home" },
				{ href: "/blog", label: "Blog" },
			]}
		>
			Something went wrong on my side, not yours. Try again, or pick another page.
		</SegmentError>
	);
}
