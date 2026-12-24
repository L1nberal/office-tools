/** Everything site-wide comes from environment variables, read when the site is built. */
const env = (value: string | undefined) => value?.trim() || undefined;

export const SITE = {
  name: env(process.env.NEXT_PUBLIC_SITE_NAME) ?? "Office Tools",
  url: (env(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000").replace(/\/+$/, ""),
  email: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  gaId: env(process.env.NEXT_PUBLIC_GA_ID),
  /** "ca-pub-…" */
  adsClient: env(process.env.NEXT_PUBLIC_ADSENSE_CLIENT),
  adSlots: {
    tool: env(process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL),
    article: env(process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE),
  },
  googleVerification: env(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
  converterSource: env(process.env.NEXT_PUBLIC_CONVERTER_SOURCE_URL),
};

/** Photos are shrunk in the browser before upload, so their limit is only about browser memory. */
export const MAX_PHOTO_MB = 50;

/** Files above this go through storage. 0 sends everything straight to the converter. */
export const STORAGE_ABOVE_MB = Number(process.env.NEXT_PUBLIC_STORAGE_ABOVE_MB) || 0;

export const MAX_FILE_MB = Number(process.env.NEXT_PUBLIC_MAX_FILE_MB) || 20;
