"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { cornerEnvelope } from "@/components/string-art/geometry";
import { atma, marckScript, spaceGrotesk } from "./fonts";

const THREADS = cornerEnvelope("br", 26);

// Everything the page needs is in this file, because it shows when the root layout itself has
// failed. If the fonts don't load either, it falls back to system ones.
const CSS = `
	html { color-scheme: dark; background: #0c0a09; }
	body { margin: 0; background: #0c0a09; color: #a8a29e; font: 400 1.25rem/1.4 ${spaceGrotesk.style.fontFamily}, ui-sans-serif, system-ui, sans-serif; }
	main { position: relative; box-sizing: border-box; min-height: 100vh; min-height: 100svh; overflow: hidden; padding: 9rem 1.5rem 7rem; }
	svg { position: absolute; right: 0; bottom: 0; width: 85%; height: 45%; }
	line { stroke: #a5b4fc; stroke-opacity: 0.25; }
	h1, p, div { position: relative; }
	h1 { margin: 0; color: #fafaf9; font: 400 3.75rem/1 ${marckScript.style.fontFamily}, ui-serif, Georgia, serif; text-wrap: balance; }
	p { margin: 1.25rem 0 0; max-width: 36rem; font-family: ${atma.style.fontFamily}, ui-sans-serif, system-ui, sans-serif; text-wrap: pretty; }
	div { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 2rem; margin-top: 2.5rem; font-size: 1.125rem; }
	button { min-height: 3rem; padding: 0 1.5rem; border: 0; border-radius: 999px; background: #4f46e5; color: #fff; font: inherit; font-weight: 500; cursor: pointer; }
	button:hover { background: #6366f1; }
	a { padding: 0.5rem 0; border-radius: 0.125rem; color: #a5b4fc; text-decoration: underline rgb(165 180 252 / 0.4); text-underline-offset: 4px; }
	a:hover { color: #c7d2fe; }
	:focus-visible { outline: 2px solid #a5b4fc; outline-offset: 4px; }
	@media (min-width: 768px) {
		main { padding: 11rem 5rem 7rem; }
		svg { width: 55%; height: 70%; }
		h1 { font-size: 4.5rem; }
	}
`;

/** Shows when the root layout fails, in place of the whole document. */
export default function GlobalError({ error }: { error: unknown }) {
	useEffect(() => {
		Sentry.captureException(error);
	}, [error]);

	return (
		<html lang="en">
			<body>
				<title>This page isn&apos;t loading · Atrin Hojjat</title>
				<style>{CSS}</style>
				<main>
					<svg aria-hidden="true">
						{THREADS.map((t, i) => (
							<line key={i} x1={`${t.x1 * 100}%`} y1={`${t.y1 * 100}%`} x2={`${t.x2 * 100}%`} y2={`${t.y2 * 100}%`} />
						))}
					</svg>
					<h1>This page isn&apos;t loading</h1>
					<p>Something went wrong on my side, not yours. Try again, or start from the home page.</p>
					<div>
						{/* Whole page loads, not retry() and <Link>: the part that failed is on every page. */}
						<button type="button" onClick={() => window.location.reload()}>
							Try again
						</button>
						{/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
						<a href="/">Home</a>
						{/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
						<a href="/blog">Blog</a>
					</div>
				</main>
			</body>
		</html>
	);
}
