"use client";

import { useEffect, useRef } from "react";
import { SITE } from "@/lib/site";
import { useText } from "./text";

/** A fixed-height ad, so the page never jumps when it loads. Renders nothing until AdSense is set up. */
export function AdSlot({ slot }: { slot: keyof typeof SITE.adSlots }) {
  const { ad } = useText();
  const id = SITE.adSlots[slot];
  const requested = useRef(false);

  useEffect(() => {
    if (!SITE.adsClient || !id || requested.current) return;
    requested.current = true;
    const w = window as { adsbygoogle?: unknown[] };
    try {
      (w.adsbygoogle ??= []).push({});
    } catch {
      // An ad blocker or an unfilled slot must not break the page.
    }
  }, [id]);

  if (!SITE.adsClient || !id) return null;
  return (
    <aside aria-label={ad} className="my-12">
      <p className="mb-1 text-center text-xs text-muted">{ad}</p>
      <ins
        className="adsbygoogle bg-desk"
        style={{ display: "block", width: "100%", height: 280 }}
        data-ad-client={SITE.adsClient}
        data-ad-slot={id}
      />
    </aside>
  );
}
