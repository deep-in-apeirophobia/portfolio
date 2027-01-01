import Link from "next/link";
import PageMain from "@/components/PageMain";

/** The one filled action on an error page. */
export const primaryAction = "inline-flex min-h-12 items-center rounded-full bg-indigo-600 px-6 text-lg font-medium text-white transition-colors duration-200 ease-out hover:bg-indigo-700";

export type ErrorLink = { href: string; label: string };

type ErrorPageProps = {
	title: string;
	/** What happened, in a sentence or two. */
	children: React.ReactNode;
	/** The main way on. Without one, the first link takes its place. */
	action?: React.ReactNode;
	links: ErrorLink[];
};

/** The page a visitor gets instead of the one they asked for. The root layout still puts the header and footer around it. */
export default function ErrorPage({ title, children, action, links }: ErrorPageProps) {
	return (
		<PageMain title={title} intro={children}>
			<div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 px-(--gutter)">
				{action}
				{links.map(({ href, label }, i) => (
					<Link
						key={href}
						href={href}
						className={
							!action && i === 0
								? primaryAction
								: "rounded-sm py-2.5 text-lg text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 transition-colors hover:text-indigo-200"
						}
					>
						{label}
					</Link>
				))}
			</div>
		</PageMain>
	);
}
