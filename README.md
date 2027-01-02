# atrin.dev

My portfolio site, live at **https://atrin.dev**. It is a Next.js app with a blog, a page of side projects and a home page drawn in string art. It runs on my own Kubernetes cluster.

[![The atrin.dev home page: a headline over two curves made of straight threads, lit pink and indigo near the top right](docs/home.webp)](https://atrin.dev)

## Worth reading

**The blog has no database.** Posts are [standard.site](https://standard.site) records in my [AT Protocol](https://atproto.com) account, the network Bluesky runs on. The server finds the host for that account, reads the records over plain `fetch` and renders them.

- [`src/lib/atproto.ts`](src/lib/atproto.ts) does the reads. A post can embed anyone's record, so it also refuses hosts that aren't public HTTPS names.
- [`src/components/blog/LeafletContent.tsx`](src/components/blog/LeafletContent.tsx) renders a post. I write in [Leaflet](https://leaflet.pub), and this reads its format.

**The blog editor saves straight from the browser to that account.** It takes markdown, images and Excalidraw drawings, and its preview uses the same renderer as the blog. Only my account can publish.

- [`src/lib/blog/markdown.ts`](src/lib/blog/markdown.ts) converts markdown to Leaflet blocks and back. The editor won't open a post that doesn't survive the round trip unchanged.
- [`src/app/blog/write/posts.ts`](src/app/blog/write/posts.ts) saves. It won't overwrite a post that changed elsewhere, and a retry after a lost reply won't publish it twice.

**[Sidequests](https://atrin.dev/sidequests) lists only what you can open.** Candidates come from my public GitHub repos and the sitemap of my share host. The server then requests each page with no credentials. A redirect, an error or a `noindex` keeps it off the list. The server looks again every half hour, and a visit more than five minutes after the last look starts a new one behind the scenes.

- [`src/lib/sidequests/select.ts`](src/lib/sidequests/select.ts) holds the rules, and [`data.ts`](src/lib/sidequests/data.ts) does the fetching.

**The project index holds still while you scroll through it.** The server sends a plain list. The browser pins it only if every row and panel fits the window, so phones, small windows and visitors without JavaScript keep the list. Resize across that line and you stay on the project you were reading.

- [`src/components/projects/pinning.ts`](src/components/projects/pinning.ts) is the arithmetic, kept away from the DOM so it can be tested. [`ProjectIndex.tsx`](src/components/projects/ProjectIndex.tsx) uses it.

**The words are in one place.** [`src/content`](src/content) has the text of the pages, the projects and the sidequests' cards. The headline is in [`HeroCopy.tsx`](src/components/HeroCopy.tsx), because part of it is set in another font. Short labels and the error pages' words are in their components.

**The string art is all straight lines.** The curves are only where the lines cross.

- [`src/components/string-art/geometry.ts`](src/components/string-art/geometry.ts) places the threads.
- [`HeroLoom.tsx`](src/components/string-art/HeroLoom.tsx) lights them around your pointer. It slides a soft-edged window over a copy that is already lit, so the threads aren't redrawn on every move.

## Run it

You need Node 22 (22.22 or later) and pnpm 11.18.0, the version pinned in `package.json`.

```bash
pnpm install
pnpm dev      # http://localhost:3000

pnpm test     # Node's built-in test runner
pnpm lint
pnpm build
```

There is nothing else to set up. The blog and sidequests read live public data, so they need a network connection, and so do the Google fonts.

Every environment variable is optional:

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_POSTHOG_KEY` | Turns on PostHog analytics. Read at build time. |
| `SENTRY_AUTH_TOKEN` | Lets `pnpm build` upload source maps to Sentry. |
| `SENTRY_ENVIRONMENT` | Names the environment on Sentry events. Without it, nothing is sent to Sentry. |

## Deployment

A push to `production` builds the Docker image and publishes the Helm chart in [`k8s/portfolio`](k8s/portfolio) to `ghcr.io/deep-in-apeirophobia/charts/portfolio` as version `0.2.<run number>`, with the new image's tag built in. The [workflow](.github/workflows/deploy-production.yaml) never talks to the cluster. Flux, running on the cluster, picks up the highest version within about a minute. It rolls back a version that doesn't become healthy, and I get a message.

- A green workflow means "published", not "live". To see what is running: `kubectl -n portfolio get helmrelease,ocirepository,pods`.
- Production settings (host, memory, probes) are in [`k8s/portfolio/values.yaml`](k8s/portfolio/values.yaml).
- To roll back, revert the commit on `production`.
- The Flux side is in the [silkroad repository](https://github.com/deep-in-apeirophobia/silkroad/tree/main/infra/portfolio).
