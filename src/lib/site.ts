/** Where the site is on the internet, without a slash at the end. A copy at another address sets NEXT_PUBLIC_SITE_URL. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://mathematical-optimization-textbook.vercel.app").replace(/\/$/, "");

/** The picture that other sites show beside a link to this one */
export const SHARE_IMAGE = {
  url: "/share.png",
  width: 1200,
  height: 630,
  alt: "Mathematical Optimization, an interactive textbook from first principles",
};
