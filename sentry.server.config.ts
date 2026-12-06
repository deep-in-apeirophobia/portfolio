// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://b4de28cba3580376a109ba050a6e2b66@o4506240933429248.ingest.us.sentry.io/4508731943616512",

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Sentry 11 collects user info, cookies and HTTP bodies unless told otherwise.
  // Keep all three out of events. This is stricter than v8, which attached request
  // cookies and bodies to server events.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpBodies: [],
  },

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
});
