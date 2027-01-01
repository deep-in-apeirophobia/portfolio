"use client";

import * as Sentry from "@sentry/nextjs";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import ErrorPage, { primaryAction, type ErrorLink } from "./ErrorPage";

/**
 * True from a click on "Try again" until the error page it was on goes away.
 * It lives outside React because a retry that fails mounts a new error page,
 * which would otherwise look as if the click had done nothing.
 */
let retrying = false;

type SegmentErrorProps = {
	error: unknown;
	/** From error.tsx: fetches the segment again and renders it. */
	retry: () => void;
	title: string;
	children: React.ReactNode;
	links: ErrorLink[];
};

/** The body of every error.tsx: reports the error, and offers a retry and the links that lead somewhere else. */
export default function SegmentError({ error, retry, title, children, links }: SegmentErrorProps) {
	const pathname = usePathname();
	const [pending, startTransition] = useTransition();
	const [failedAgain] = useState(() => retrying);
	const button = useRef<HTMLButtonElement | null>(null);
	const noteId = useId();

	// A boundary catches the error, so Sentry's own handlers never see it.
	useEffect(() => {
		Sentry.captureException(error);
	}, [error]);

	useEffect(() => {
		// The button that was clicked is gone. Focusing its replacement also reads out the note.
		if (failedAgain) button.current?.focus();
		return () => {
			retrying = false;
		};
	}, [failedAgain]);

	const tryAgain = () => {
		if (pending) return;
		retrying = true;
		startTransition(() => retry());
	};

	return (
		<ErrorPage
			title={title}
			links={links.filter(({ href }) => href !== pathname)}
			action={
				<button
					ref={button}
					type="button"
					onClick={tryAgain}
					aria-disabled={pending}
					aria-describedby={failedAgain ? noteId : undefined}
					className={`${primaryAction} aria-disabled:cursor-progress aria-disabled:bg-indigo-700`}
				>
					{pending ? "Trying again…" : "Try again"}
				</button>
			}
		>
			{/* The page that failed may not have got as far as setting a title. */}
			<title>{`${title} · Atrin Hojjat`}</title>
			<p>{children}</p>
			{failedAgain && (
				<p id={noteId} className="mt-4 text-stone-200">
					That didn&apos;t work. Give it a few minutes before the next try.
				</p>
			)}
		</ErrorPage>
	);
}
