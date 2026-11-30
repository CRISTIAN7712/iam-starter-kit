const standard = new Set(["summary", "users", "roles", "permissions", "audit", "sessions", "account"]);
const filterKeys = new Set(["page","size","sort","search","status","role","module","userId","from","to","action","resourceType","result"]);

export function readRoute(hash = location.hash) {
  const [raw, query = ""] = hash.slice(1).split("?", 2);
  const view = raw.replace(/^\//, "") || "summary";
  const filters = {};
  for (const [key, value] of new URLSearchParams(query)) {
    if (filterKeys.has(key) && value) filters[key] = value;
  }
  return { view, filters, known: standard.has(view) };
}

export function routeHash(view, filters = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (filterKeys.has(key) && value !== undefined && value !== "" && value !== null) query.set(key, value);
  }
  return "#/" + view + (query.size ? "?" + query : "");
}

export function navigate(view, filters, { replace = false } = {}) {
  const hash = routeHash(view, filters);
  if (hash === location.hash) return false;
  history[replace ? "replaceState" : "pushState"](null, "", hash);
  return true;
}
