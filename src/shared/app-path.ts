/** Public GitHub Pages address for this app. Other projects share the origin. */
export const APP_ORIGIN = "https://dippaun.github.io";
export const APP_PATH = "/global-business-clock";

export function isAppPath(pathname: string): boolean {
  return pathname === APP_PATH || pathname === `${APP_PATH}/` || pathname.startsWith(`${APP_PATH}/`);
}

/**
 * The extension syncs only from this app's path.
 * `extraOrigins` is for a local test build and must stay empty in the shipped extension.
 */
export function isTrustedAppUrl(href: string, extraOrigins: readonly string[] = []): boolean {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  if (!isAppPath(url.pathname)) return false;
  if (url.origin === APP_ORIGIN) return true;
  return extraOrigins.includes(url.origin);
}
