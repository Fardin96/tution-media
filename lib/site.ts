// The public site address. Canonicals and metadataBase read it so a preview or custom domain only
// changes NEXT_PUBLIC_SITE_URL. An empty value counts as unset, and the trailing slash is dropped so
// "/tutors" joins cleanly.
const DEFAULT_SITE_URL = "https://tution-media-mocha.vercel.app";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL
).replace(/\/+$/, "");
