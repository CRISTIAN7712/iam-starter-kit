import assert from "node:assert/strict";
import { OPERATIONS } from "../operations.js";
import { readRoute, routeHash } from "../js/core/router.js";
import { createClient } from "../api.js";
import { API_BASE } from "../config.js";

assert.equal(OPERATIONS.length, 50);
assert.equal(new Set(OPERATIONS.map(operation => operation.key)).size, 50);
assert.deepEqual(readRoute(routeHash("users", { search:"Ángela", role:"USER", size:20, unknown:"discard" })),
  {view:"users",filters:{search:"Ángela",role:"USER",size:"20"},known:true});
assert.equal(readRoute("#/bad").known, false);
assert.equal(readRoute("").view, "summary");

const originalFetch = globalThis.fetch;
const storage = new Map();
globalThis.sessionStorage = {
  getItem(key) { return storage.get(key) ?? null; },
  setItem(key, value) { storage.set(key,value); },
  removeItem(key) { storage.delete(key); }
};
const calls = { login:0, refresh:0, writes:0, reads:0 };
let restricted = false;
let revision = 0;
function response(status,data) {
  return new Response(status === 204 ? null : JSON.stringify(data),
    {status,headers:{"Content-Type":"application/json"}});
}
globalThis.fetch = async (url, options) => {
  if (url.endsWith("/auth/login")) {
    calls.login++;
    return response(200,{data:{accessToken:"access-0",refreshToken:"refresh-0",mustChangePassword:restricted}});
  }
  if (url.endsWith("/auth/refresh")) {
    calls.refresh++;
    revision++;
    return response(200,{data:{accessToken:"access-"+revision,refreshToken:"refresh-"+revision,mustChangePassword:false}});
  }
  if (url.endsWith("/auth/logout")) return response(204);
  if (options.method === "POST") {
    calls.writes++;
    return response(401,{});
  }
  calls.reads++;
  return options.headers.get("Authorization") === "Bearer access-"+revision
    ? response(200,{data:[]}) : response(401,{});
};

try {
  const client = createClient(() => {});
  await client.login({identifier:"fixture", password:"fixture"});
  assert.deepEqual([...storage.values()],["refresh-0"]);
  await Promise.all([client.refresh(),client.refresh(),client.refresh()]);
  assert.equal(calls.refresh,1);
  const restored = createClient(() => {});
  await restored.restore();
  assert.equal(calls.refresh,2);
  await restored.request("/api/v1/users");
  revision++;
  await restored.request("/api/v1/users");
  assert.equal(calls.refresh,3);
  await assert.rejects(restored.request("/api/v1/users",{method:"POST",body:{}}), /renovó tu sesión/);
  assert.equal(calls.writes,1);
  await restored.logout();
  assert.equal(storage.size,0);
  restricted = true;
  await client.login({identifier:"restricted",password:"fixture"});
  assert.equal(storage.size,0);
  await assert.rejects(client.refresh());
  client.clear();
} finally {
  globalThis.fetch = originalFetch;
}
console.log("Correcto: catálogo, router, restauración, rotación concurrente, lectura renovada y mutaciones sin repetición.");

if (process.argv.includes("--live")) {
  const response = await fetch(API_BASE + "/v3/api-docs");
  assert.ok(response.ok, "OpenAPI no está disponible");
  const { paths } = await response.json();
  const verbs = new Set(["get","post","put","patch","delete"]);
  const actual = Object.entries(paths).flatMap(([path, actions]) => Object.keys(actions)
    .filter(method => verbs.has(method)).map(method => method.toUpperCase() + " " + path));
  assert.deepEqual(actual.sort(), OPERATIONS.map(o=>o.key).sort());
  for (const item of OPERATIONS) {
    const real = paths[item.path][item.method.toLowerCase()];
    const required = (real.description || "").match(/\b(?:USER|ROLE|PERMISSION|SESSION|AUDIT)_[A-Z_]+\b/g) || [];
    assert.deepEqual(item.permissions.sort(), required.sort(), item.key);
    assert.equal(item.superOnly, (real.description || "").includes("SUPER_ADMIN"), item.key);
  }
  console.log("Correcto: 50 métodos, rutas y permisos coinciden con OpenAPI real.");
}
