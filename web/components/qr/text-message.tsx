"use client";

import { useState, useSyncExternalStore } from "react";
import { readTextPage } from "@/lib/qr";
import { useText } from "../text";

const subscribe = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};

/** Shows a scanned message as plain text. Nothing in it is turned into a link or run as code. */
export function TextMessage() {
  const labels = useText().textPage;
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const [copied, setCopied] = useState(false);
  const text = hash === null ? "" : readTextPage(hash);
  return (
    <div className="px-4 py-10 sm:py-16" style={{ background: "#5fd6c4" }}>
      <div className="sheet mx-auto min-h-64 max-w-2xl p-6 sm:p-10">
        <h1 className="pr-10 text-[15px] font-semibold text-muted">{labels.title}</h1>
        {text === null ? (
          <p className="mt-4 text-xl">{labels.damaged}</p>
        ) : (
          <>
            <p className="filename mt-4 text-xl leading-relaxed break-words whitespace-pre-wrap sm:text-2xl">{text}</p>
            <p className="mt-10 border-t border-line pt-4 text-[15px] text-muted">
              {labels.note}
            </p>
            {typeof navigator !== "undefined" && navigator.clipboard && (
              <button
                type="button"
                className="btn-plain mt-4"
                onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}
              >
                <span aria-live="polite">{copied ? labels.copied : labels.copy}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
