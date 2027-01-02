import { whenIdle } from "./whenIdle";

// Set for the production image only (next.config.ts), so other builds report nothing.
const environment = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT;

let ready: typeof import("./sentryClient") | undefined;

/** Sentry is a large script, so it is downloaded once the page has loaded and settled. */
const sentry = environment && typeof window !== "undefined"
	? whenIdle().then(() => import("./sentryClient")).then((client) => {
			client.start(environment);
			ready = client;
			return client;
		})
	: undefined;
// A blocked or failed download only means that nothing is reported.
sentry?.catch(() => {});

/** Reports an error, now or as soon as Sentry is there. */
export function reportError(error: unknown) {
	sentry?.then(({ captureException }) => captureException(error)).catch(() => {});
}

/** Catches what goes wrong before Sentry is there to do it itself. */
export function watchForEarlyErrors() {
	if (!sentry) return;
	// Marked as Sentry marks what it catches itself, or these wouldn't count as crashes.
	const uncaught = (type: string, error: unknown) =>
		void sentry.then(({ captureException }) =>
			captureException(error, { mechanism: { type: `auto.browser.global_handlers.${type}`, handled: false } })).catch(() => {});
	const onError = (e: ErrorEvent) => uncaught("onerror", e.error || e.message);
	const onRejection = (e: PromiseRejectionEvent) => uncaught("onunhandledrejection", e.reason);
	const stop = () => {
		window.removeEventListener("error", onError);
		window.removeEventListener("unhandledrejection", onRejection);
	};
	window.addEventListener("error", onError);
	window.addEventListener("unhandledrejection", onRejection);
	sentry.then(stop, stop);
}

/** Lets Sentry time navigations within the site. One that starts before Sentry is there can't be timed any more. */
export function reportNavigation(href: string, type: "push" | "replace" | "traverse") {
	ready?.captureRouterTransitionStart(href, type);
}
