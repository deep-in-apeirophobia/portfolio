// What the browser, server and edge set-ups of Sentry have in common. Next's config reads it too, so no imports here.

const KEY = "b4de28cba3580376a109ba050a6e2b66";
const HOST = "o4506240933429248.ingest.us.sentry.io";
const PROJECT = "4508731943616512";

export const SENTRY_DSN = `https://${KEY}@${HOST}/${PROJECT}`;

/** Where browsers send what the content security policy caught. */
export const SENTRY_POLICY_REPORTS = `https://${HOST}/api/${PROJECT}/security/?sentry_key=${KEY}`;

/** One page view in ten is timed. */
export const TRACES_SAMPLE_RATE = 0.1;
