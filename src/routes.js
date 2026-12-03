export function gameRoute(pathname, search) {
  if (/^\/city\/?$/.test(pathname)) return 'city';
  if (/^\/journey\/?$/.test(pathname)) return 'journey';
  if (pathname === '/') {
    const params = new URLSearchParams(search);
    if (['version', 'hazards', 'fliers'].some((key) => params.has(key))) return 'legacy-journey';
  }
  return 'platform';
}
