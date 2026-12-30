// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://b4de28cba3580376a109ba050a6e2b66@o4506240933429248.ingest.us.sentry.io/4508731943616512",

  // Set in the production image only (see the Dockerfile), so a build on a laptop reports nothing.
  enabled: Boolean(process.env.SENTRY_ENVIRONMENT),

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 0.1,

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
