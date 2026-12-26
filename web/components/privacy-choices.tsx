"use client";

import { useText } from "./text";

/** Reopens Google's consent message, which AdSense provides where the law requires it. */
export function PrivacyChoices() {
  const text = useText();
  return (
    <button
      type="button"
      className="cursor-pointer text-left hover:underline"
      onClick={() => {
        const w = window as { googlefc?: { callbackQueue?: unknown[]; showRevocationMessage?: () => void } };
        const fc = (w.googlefc ??= {});
        (fc.callbackQueue ??= []).push(() => fc.showRevocationMessage?.());
      }}
    >
      {text.adChoices}
    </button>
  );
}
