/** Keep authentication return URLs on this site and avoid authentication loops. */
export function safeAuthRedirect(value: unknown, origin = "https://local.invalid"): string {
  if (typeof value !== "string" || !value || /[\u0000-\u001f\\]/.test(value)) return "/";
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || /^\/(sign-in|sign-up|sso-callback)(\/|$)/.test(url.pathname)) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return "/"; }
}

export function authHref(path: "/sign-in" | "/sign-up", redirectTo: string) {
  return `${path}?${new URLSearchParams({ redirect_url: redirectTo })}`;
}
