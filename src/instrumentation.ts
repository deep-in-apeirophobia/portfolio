import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Proxying /ingest puts 11 close listeners on one response, one over Node's default
    // limit for a leak warning. They go when the response does, so allow a few more.
    const { EventEmitter } = await import('node:events');
    EventEmitter.defaultMaxListeners = 20;

    await import('../sentry.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('../sentry.edge.config');
  }
}

export const onRequestError = Sentry.captureRequestError;
