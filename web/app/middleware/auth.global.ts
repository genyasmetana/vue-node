const GUEST_ONLY_ROUTES = ['/login', '/register'];

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore();
  if (!auth.loaded) {
    await auth.fetchMe();
  }

  const isGuestOnly = GUEST_ONLY_ROUTES.includes(to.path);
  if (!auth.isLoggedIn && !isGuestOnly) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } });
  }
  if (auth.isLoggedIn && isGuestOnly) {
    return navigateTo('/');
  }
});
