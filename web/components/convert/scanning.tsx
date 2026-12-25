"use client";

import { useObjectUrl } from "./result";

/** The photo with a light passing over it while the server looks at it. */
export function Scanning({ photo }: { photo: File }) {
  const url = useObjectUrl(photo);
  if (!url) return <div className="h-56 sm:h-72" />;
  return (
    <div className="relative max-w-full overflow-hidden rounded-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="h-56 max-w-full object-contain sm:h-72" />
      <div className="scan-light" />
    </div>
  );
}
