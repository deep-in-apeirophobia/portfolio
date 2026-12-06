FROM node:22-alpine3.23 as base

ARG SENTRY_AUTH_TOKEN
ENV SENTRY_AUTH_TOKEN ${SENTRY_AUTH_TOKEN}
ARG SENTRY_ENVIRONMENT
ENV SENTRY_ENVIRONMENT ${SENTRY_ENVIRONMENT}
ARG NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_KEY ${NEXT_PUBLIC_POSTHOG_KEY}

WORKDIR /app

# Install exactly what pnpm-lock.yaml records, with the pnpm version package.json pins.
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY . .

# next build stopped running ESLint in Next 16, so lint explicitly to keep the gate.
RUN pnpm lint

RUN pnpm build

FROM node:22-alpine3.23 as release

WORKDIR /app

ARG NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_KEY ${NEXT_PUBLIC_POSTHOG_KEY}
ARG SENTRY_ENVIRONMENT
ENV SENTRY_ENVIRONMENT ${SENTRY_ENVIRONMENT}

ARG NODE_ENV
ENV NODE_ENV ${NODE_ENV:-production}

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/package.json ./package.json
COPY --from=base /app/.next ./.next
COPY --from=base /app/public ./public
# next start reads runtime settings (images.*) from the config file, not from .next.
COPY --from=base /app/next.config.ts ./next.config.ts

EXPOSE 3000

CMD ["npm", "start"]

