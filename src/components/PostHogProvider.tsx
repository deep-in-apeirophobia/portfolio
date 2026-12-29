"use client"

import posthog from "posthog-js"
import { PostHogProvider as PHProvider } from "posthog-js/react"
import { Suspense, useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"

// Inlined at build time. Without it (local dev, PR images) analytics stay off.
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  if (!POSTHOG_KEY) return <>{children}</>

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageView apiKey={POSTHOG_KEY} />
      </Suspense>
      {children}
    </PHProvider>
  )
}

function PostHogPageView({ apiKey }: { apiKey: string }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Init lives here, above the pageview effect, because child effects run before
  // parent effects: from the provider it would run too late and posthog-js would
  // drop the first pageview.
  useEffect(() => {
    posthog.init(apiKey, {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      capture_pageview: false, // We capture pageviews manually
      capture_pageleave: true, // Enable pageleave capture
      debug: process.env.NODE_ENV === "development",
    })
  }, [apiKey])

  useEffect(() => {
    if (pathname) {
      let url = window.origin + pathname
      const search = searchParams.toString()
      if (search) {
        url += "?" + search
      }
      posthog.capture("$pageview", { "$current_url": url })
    }
  }, [pathname, searchParams])

  return null
}
