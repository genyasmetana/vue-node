const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';

export default defineEventHandler(async (event) => {
  const isPageRequest = getRequestHeader(event, 'accept')?.includes('text/html');
  if (!isPageRequest || getCookie(event, ACCESS_COOKIE) || !getCookie(event, REFRESH_COOKIE)) {
    return;
  }

  const { apiBaseUrl } = useRuntimeConfig(event);
  const cookieHeader = getRequestHeader(event, 'cookie') ?? '';
  const response = await $fetch.raw(new URL('/auth/refresh', apiBaseUrl).toString(), {
    method: 'POST',
    headers: { cookie: cookieHeader },
    ignoreResponseError: true,
  });
  if (!response.ok) {
    return;
  }

  const setCookies = response.headers.getSetCookie();
  for (const setCookie of setCookies) {
    appendResponseHeader(event, 'set-cookie', setCookie);
  }
  event.node.req.headers.cookie = mergeCookieHeader(cookieHeader, setCookies);
});
