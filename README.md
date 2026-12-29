This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deployment

A push to `production` builds the Docker image and publishes the Helm chart in `k8s/portfolio` to `ghcr.io/deep-in-apeirophobia/charts/portfolio` as version `0.2.<run number>`, with the new image's tag built in. Flux on the cluster picks up the highest version within about a minute. It rolls back a version that doesn't become healthy, and the owner gets a message.

- The green workflow means "published", not "live". To see what is running: `kubectl -n portfolio get helmrelease,ocirepository,pods`.
- Production settings (host, memory, probes) are in `k8s/portfolio/values.yaml`.
- To roll back, revert the commit on `production`.
- The Flux side is in the [silkroad repository](https://github.com/deep-in-apeirophobia/silkroad/tree/main/infra/portfolio).
