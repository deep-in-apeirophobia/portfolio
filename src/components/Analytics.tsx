"use client"

import { Suspense, useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { whenIdle } from "@/lib/whenIdle"

// Inlined at build time. Without it (local dev, PR images) analytics stay off.
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY

/** PostHog, downloaded and started once the page has loaded and has nothing better to do. */
let client: Promise<typeof import("posthog-js").default> | undefined
const posthog = (key: string) => client ??= whenIdle().then(() => import("posthog-js")).then(({ default: posthog }) => {
  posthog.init(key, {
    api_host: "/ingest",
    ui_host: "https://us.posthog.com",
    capture_pageview: false, // We capture pageviews manually
    capture_pageleave: true, // Enable pageleave capture
    disable_surveys: true, // None are running, and they cost every visitor a script
    debug: process.env.NODE_ENV === "development",
  })
  return posthog
})

export function Analytics() {
  if (!POSTHOG_KEY) return null
  return (
    <Suspense fallback={null}>
      <PageView apiKey={POSTHOG_KEY} />
    </Suspense>
  )
}

function PageView({ apiKey }: { apiKey: string }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Taken now: by the time PostHog is ready the visitor may have moved on.
    const search = searchParams.toString()
    const url = window.origin + pathname + (search ? "?" + search : "")
    const timestamp = new Date()
    // Never reject into the page: a blocked or failed download only means no analytics.
    posthog(apiKey).then((ready) => ready.capture("$pageview", { "$current_url": url, "$pathname": pathname }, { timestamp })).catch(() => {})
  }, [apiKey, pathname, searchParams])

  return null
}
