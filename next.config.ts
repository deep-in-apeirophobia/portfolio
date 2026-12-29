import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// The Docker image ships only the files the server needs (see Dockerfile).
	output: "standalone",
	// Next 16 raised the optimized-image cache TTL to 4 hours and dropped 16 from imageSizes;
	// keep the Next 15 defaults so cached images and srcsets stay as they were.
	images: {
		minimumCacheTTL: 60,
		imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
	},
	async rewrites() {
		return [
			// PostHog reverse proxy (US region, matching the project key). Asset paths must
			// come before the catch-all, which sends everything else to the ingestion host.
			{
				source: "/ingest/static/:path*",
				destination: "https://us-assets.i.posthog.com/static/:path*",
			},
			{
				source: "/ingest/array/:path*",
				destination: "https://us-assets.i.posthog.com/array/:path*",
			},
			{
				source: "/ingest/:path*",
				destination: "https://us.i.posthog.com/:path*",
			},
		];
	},
	async redirects() {
		return [
			// The Leaflet publication's url is https://atrin.dev and each post's
			// standard.site path is "/<rkey>", so canonical post URLs land on the
			// site root. Send any TID-shaped root path to the blog route, which
			// then redirects to the post's /blog/<slug>-<rkey> URL.
			{
				source: "/:rkey([234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12})",
				destination: "/blog/:rkey",
				permanent: false,
			},
		];
	},
	skipTrailingSlashRedirect: true,
};

export default withSentryConfig(nextConfig, {
	// For all available options, see:
	// https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/build/

	org: "cactus-66",
	project: "atrin-portfolio",

	// Only print logs for uploading source maps in CI
	silent: !process.env.CI,

	// For all available options, see:
	// https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

	// Upload a larger set of source maps for prettier stack traces (increases build time)
	widenClientFileUpload: true,

	// Automatically annotate React components to show their full name in breadcrumbs and session replay
	reactComponentAnnotation: {
		enabled: true,
	},

	// Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
	// This can increase your server load as well as your hosting bill.
	// Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
	// side errors will fail.
	tunnelRoute: "/monitoring",

	// Source maps are uploaded to Sentry and then deleted from the build output, so browsers never get them.

	// Tree-shake Sentry's own debug logging out of the bundle
	bundleSizeOptimizations: {
		excludeDebugStatements: true,
	},
});
