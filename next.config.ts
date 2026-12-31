import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { SENTRY_POLICY_REPORTS } from "./src/lib/sentryOptions";

// Set for the production image only (Dockerfile). Everything that reports to Sentry is off without it.
const sentryEnvironment = process.env.SENTRY_ENVIRONMENT || "";

/**
 * Scripts, styles and connections the pages are meant to use. Report-only for
 * now: production reports to Sentry what would have been blocked, and nothing
 * is, so a mistake here can't break the site. Next's inline scripts need 'unsafe-inline'.
 */
const TRIAL_POLICY = [
	"default-src 'self'",
	"script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' https: data: blob:",
	"media-src 'self' https: blob:",
	"font-src 'self' data:",
	"connect-src 'self' https: wss:",
	"worker-src 'self' blob:",
	"frame-src 'self' https:",
	...(sentryEnvironment ? [`report-uri ${SENTRY_POLICY_REPORTS}`] : []),
].join("; ");

const SECURITY_HEADERS = [
	// This host only. Atrin's other sites on subdomains decide for themselves.
	{ key: "Strict-Transport-Security", value: "max-age=31536000" },
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
	{ key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
	{ key: "Content-Security-Policy-Report-Only", value: TRIAL_POLICY },
];

const nextConfig: NextConfig = {
	poweredByHeader: false,
	// Sentry in the browser needs the setting too, and only NEXT_PUBLIC_ names get there.
	env: { NEXT_PUBLIC_SENTRY_ENVIRONMENT: sentryEnvironment },
	// The Docker image ships only the files the server needs (see Dockerfile).
	output: "standalone",
	// Next 16 dropped 16 from imageSizes; keep the Next 15 list so srcsets stay as they were.
	images: {
		// A year. Every resized picture is imported, so a changed file gets a new address.
		minimumCacheTTL: 31536000,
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
	async headers() {
		return [
			// The blog's media route sets its own, stricter policy.
			{ source: "/((?!blog/media/|ingest/|monitoring).*)", headers: SECURITY_HEADERS },
			// Made for each request, but the same for everyone. Next would say no-store, and then
			// the browser can't bring the page back at once when the visitor goes back to it.
			...["/blog", "/blog/:post([^/.]+)", "/sidequests"].map((source) => ({
				source,
				headers: [{ key: "Cache-Control", value: "private, no-cache" }],
			})),
		];
	},
	async redirects() {
		return [
			// One address for each page. Next would do this itself, but it is off for PostHog's
			// sake (skipTrailingSlashRedirect), whose addresses end in a slash.
			{ source: "/:path((?!ingest/|monitoring).+)/", destination: "/:path", permanent: true },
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
		enabled: Boolean(sentryEnvironment),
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
