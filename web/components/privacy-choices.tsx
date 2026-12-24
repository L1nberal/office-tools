"use client";

/** Reopens Google's consent message, which AdSense provides where the law requires it. */
export function PrivacyChoices() {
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
      Ad privacy choices
    </button>
  );
}
