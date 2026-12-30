// Sentry for the browser. Next.js runs this file before the app hydrates.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { whenIdle } from "@/lib/whenIdle";

// Set for the production image only (next.config.ts), so other builds report nothing.
const environment = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT;

Sentry.init({
  dsn: "https://b4de28cba3580376a109ba050a6e2b66@o4506240933429248.ingest.us.sentry.io/4508731943616512",

  enabled: Boolean(environment),
  environment,

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 0.1,

  // Define how likely Replay events are sampled.
  // This sets the sample rate to be 10%. You may want this to be 100% while
  // in development and sample at a lower rate in production
  replaysSessionSampleRate: 0.1,

  // Define how likely Replay events are sampled when an error occurs.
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

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
});

// Session replay is a large script, so it is added once the page has settled.
// An error before then is still reported, without a replay.
if (environment) {
  whenIdle()
    .then(() => import("@/lib/sentryReplay"))
    .then(({ replayIntegration }) => Sentry.addIntegration(replayIntegration()))
    .catch(() => {});
}

// Lets Sentry trace client-side navigations in the App Router.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
