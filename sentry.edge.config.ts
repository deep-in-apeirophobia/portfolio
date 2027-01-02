// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { SENTRY_DSN, TRACES_SAMPLE_RATE } from "./src/lib/sentryOptions";

Sentry.init({
  dsn: SENTRY_DSN,

  // Set in the production image only (see the Dockerfile), so a build on a laptop reports nothing.
  enabled: Boolean(process.env.SENTRY_ENVIRONMENT),

  tracesSampleRate: TRACES_SAMPLE_RATE,

  // Sentry 11 collects user info, cookies and HTTP bodies unless told otherwise.
  // Keep all three out of events. This is stricter than v8, which attached request
  // cookies and bodies to server events.
  dataCollection: {
    userInfo: false,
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
