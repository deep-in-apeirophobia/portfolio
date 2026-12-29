FROM node:22-alpine3.23 AS base

ARG SENTRY_ENVIRONMENT
ENV SENTRY_ENVIRONMENT=${SENTRY_ENVIRONMENT}
ARG NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_KEY=${NEXT_PUBLIC_POSTHOG_KEY}

WORKDIR /app

# Install exactly what pnpm-lock.yaml records, with the pnpm version package.json pins.
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY . .

# next build stopped running ESLint in Next 16, so lint explicitly to keep the gate.
RUN pnpm lint

# The Sentry token is a build secret, not an ARG: the build cache and the image's
# provenance are public, and both record build args. Without it the build still
# works and skips the source map upload.
RUN --mount=type=secret,id=sentry_auth_token,env=SENTRY_AUTH_TOKEN pnpm build

FROM node:22-alpine3.23 AS release

WORKDIR /app

ARG NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_KEY=${NEXT_PUBLIC_POSTHOG_KEY}
ARG SENTRY_ENVIRONMENT
ENV SENTRY_ENVIRONMENT=${SENTRY_ENVIRONMENT}

ARG NODE_ENV
ENV NODE_ENV=${NODE_ENV:-production}

# server.js listens on $HOSTNAME, which a container runtime sets to the pod name.
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# The standalone output holds server.js, the resolved next.config and only the
# node_modules the server needs. Static files are not part of it.
# Owned by node: the server writes its fetch, page and image caches to .next.
COPY --from=base --chown=node:node /app/.next/standalone ./
COPY --from=base --chown=node:node /app/.next/static ./.next/static
COPY --from=base /app/public ./public

USER node

EXPOSE 3000

CMD ["node", "server.js"]
