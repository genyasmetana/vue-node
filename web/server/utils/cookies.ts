export function mergeCookieHeader(cookieHeader: string, setCookies: string[]): string {
  const cookies = new Map<string, string>();
  for (const pair of cookieHeader.split(';')) {
    const [name, ...value] = pair.trim().split('=');
    if (name) {
      cookies.set(name, value.join('='));
    }
  }
  for (const setCookie of setCookies) {
    const [pair = ''] = setCookie.split(';');
    const [name, ...value] = pair.trim().split('=');
    if (name) {
      cookies.set(name, value.join('='));
    }
  }
  return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
}
