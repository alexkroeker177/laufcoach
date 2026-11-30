"use client"

import * as React from "react"
import Script from "next/script"

type CalendlyPrefill = { name?: string; email?: string }

declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (options: {
        url: string
        parentElement: HTMLElement
        prefill?: CalendlyPrefill
      }) => void
    }
  }
}

export function CalendlyEmbed({ url, prefill }: { url: string; prefill?: CalendlyPrefill }) {
  const ref = React.useRef<HTMLDivElement>(null)

  const init = React.useCallback(() => {
    const el = ref.current
    if (!el || !window.Calendly) return
    el.replaceChildren()
    const embedUrl = new URL(url)
    embedUrl.searchParams.set("hide_event_type_details", "1")
    if (prefill?.name) embedUrl.searchParams.set("name", prefill.name)
    if (prefill?.email) embedUrl.searchParams.set("email", prefill.email)
    window.Calendly.initInlineWidget({ url: embedUrl.toString(), parentElement: el })
  }, [url, prefill])

  React.useEffect(() => {
    if (window.Calendly) init()
  }, [init])

  return (
    <>
      <Script
        src="https://assets.calendly.com/assets/external/widget.js"
        strategy="afterInteractive"
        onReady={init}
      />
      <div ref={ref} className="h-[700px] w-full min-w-[320px]" />
    </>
  )
}
