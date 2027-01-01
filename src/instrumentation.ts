import * as Sentry from '@sentry/nextjs';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Proxying /ingest puts 11 close listeners on one response, one over Node's default
    // limit for a leak warning. They go when the response does, so allow a few more.
    const { EventEmitter } = await import('node:events');
    EventEmitter.defaultMaxListeners = 20;

    await import('../sentry.server.config');

    // So that the first visitor after a deploy doesn't wait for it. It never throws.
    if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) {
      const { listSidequests } = await import('@/lib/sidequests/data');
      void listSidequests();
    }
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('../sentry.edge.config');
  }
}

export const onRequestError = Sentry.captureRequestError;
