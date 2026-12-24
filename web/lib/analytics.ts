type Event = "tool_start" | "tool_success" | "tool_error" | "tool_download";

/** Sends an event to Google Analytics when it is set up. Never pass file names or contents. */
export function track(event: Event, params: { tool: string; reason?: string; format?: string }) {
  const w = window as { gtag?: (...args: unknown[]) => void };
  w.gtag?.("event", event, params);
}
