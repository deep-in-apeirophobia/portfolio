"use client";

import SegmentError from "@/components/errors/SegmentError";

export default function BlogError({ error, retry }: { error: unknown; retry: () => void }) {
	return (
		<SegmentError
			error={error}
			retry={retry}
			title="The blog isn't loading"
			links={[
				{ href: "/blog", label: "All posts" },
				{ href: "/", label: "Home" },
			]}
		>
			Something went wrong on my side, not yours. Trying again often fixes it.
		</SegmentError>
	);
}
