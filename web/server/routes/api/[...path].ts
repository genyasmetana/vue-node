export default defineEventHandler((event) => {
  const { apiBaseUrl } = useRuntimeConfig(event);
  const target = new URL(event.path.replace(/^\/api/, ''), apiBaseUrl);
  return proxyRequest(event, target.toString());
});
