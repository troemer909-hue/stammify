export function familyBase(pathname: string) {
  const firstSegment = pathname.match(/^\/([^/]+)/)?.[1];
  return firstSegment && firstSegment !== "familie" ? `/${firstSegment}` : null;
}

export function routeFor(pathname: string, target: string) {
  const base = familyBase(pathname);
  if (target === "familie") return "/familie";
  return base ? `${base}/${target}` : "/familie";
}
