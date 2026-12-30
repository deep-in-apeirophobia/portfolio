import * as Sentry from "@sentry/nextjs";
import { SENTRY_DSN, TRACES_SAMPLE_RATE } from "./sentryOptions";

// The browser's Sentry, on its own so that it is a separate download (see instrumentation-client.ts).
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

export function start(environment: string) {
	Sentry.init({
		dsn: SENTRY_DSN,
		environment,
		integrations: [Sentry.replayIntegration()],
		tracesSampleRate: TRACES_SAMPLE_RATE,

		// Replays: a tenth of all visits, and every visit where something breaks.
		replaysSessionSampleRate: 0.1,
		replaysOnErrorSampleRate: 1.0,

		// Sentry 11 collects cookies and HTTP bodies unless told otherwise; keep both out,
		// as the v8 browser SDK did. userInfo stays on: in the browser it only lets Sentry
		// infer the visitor's IP, which v8 also allowed (users-affected counts, geo).
		dataCollection: {
			userInfo: true,
			cookies: false,
			httpBodies: [],
		},

		// Sentry 11 appends the hostname to "Failed to fetch"-style errors in place, and the
		// editor shows those messages. Add it only to Sentry's events, so the app sees the
		// same text it did on v8.
		enhanceFetchErrorMessages: "report-only",
	});
}

export const { captureException, captureRouterTransitionStart } = Sentry;
