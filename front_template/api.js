import { API_BASE } from "./config.js";

const auth = "/api/v1/auth";
const base = new URL(API_BASE);
if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
  throw new Error("Configura una URL HTTP o HTTPS válida en config.js.");
}
const origin = base.href.replace(/\/$/, "");
const storageKey = "access.refresh:" + origin;
const messages = {
  "Authentication failed": "Revisa tu usuario y contraseña.",
  "Access denied": "Tu cuenta no tiene acceso a esta acción.",
  "Unsupported sort field": "Elige un campo de orden válido.",
  "Password fails the configured password policy or confirmation": "Revisa la longitud y la confirmación de la contraseña.",
  "The operation conflicts with existing data": "Los datos ya existen o entran en conflicto con otro registro."
};
const statusMessages = {
  400: "Revisa los datos enviados.",
  401: "Las credenciales o la sesión no son válidas.",
  403: "Tu cuenta no tiene acceso a esta acción.",
  404: "No encontramos el recurso solicitado.",
  409: "La acción entra en conflicto con el estado del recurso.",
  422: "Corrige los datos antes de continuar.",
  500: "El servidor presentó un error. Intenta de nuevo más tarde." ,
  429: "Hay demasiadas solicitudes. Espera unos instantes y vuelve a intentarlo."
};

export class ApiError extends Error {
  constructor(status, payload, retryAfter) {
    super(messages[payload?.detail] || statusMessages[status] || "La API no pudo completar la solicitud.");
    this.status = status;
    this.fields = payload?.errors;
    this.retryAfter = retryAfter;
    this.detail = payload?.detail;
  }
}

export function createClient(onSessionEnded, onExpiryWarning = () => {}) {
  let session;
  let renewal;
  let generation = 0;
  let warningTimer;
  let refreshTimer;

  function stored(value) {
    try {
      if (value === undefined) return sessionStorage.getItem(storageKey);
      if (value === null) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, value);
    } catch {
      return null;
    }
  }

  async function send(path, { method = "GET", body, token, signal } = {}) {
    const headers = new Headers({ Accept: "application/json, application/problem+json" });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", "Bearer " + token);
    let response;
    const timeout = AbortSignal.timeout(15_000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      response = await fetch(origin + path, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store", credentials: "omit", redirect: "error", signal: requestSignal
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      if (timeout.aborted) throw new Error("La API tardó demasiado en responder.");
      throw new Error("No se pudo conectar con la API. Comprueba el backend y el origen permitido por CORS.");
    }
    const type = response.headers.get("Content-Type") || "";
    const payload = response.status !== 204 && type.includes("json") ? await response.json() : undefined;
    if (!response.ok) throw new ApiError(response.status, payload, response.headers.get("Retry-After"));
    return payload;
  }

  function clear() {
    generation++;
    clearTimeout(warningTimer);
    clearTimeout(refreshTimer);
    stored(null);
    session = undefined;
    renewal = undefined;
  }

  function accept(data) {
    session = data;
    stored(data.mustChangePassword ? null : data.refreshToken);
    clearTimeout(warningTimer);
    clearTimeout(refreshTimer);
    const remaining = Date.parse(data.expiresAt) - Date.now();
    if (!Number.isFinite(remaining)) return;
    if (data.mustChangePassword) {
      warningTimer = setTimeout(() => onExpiryWarning(true), Math.max(0, remaining - 60_000));
      return;
    }
    warningTimer = setTimeout(() => onExpiryWarning(false), Math.max(0, remaining - 55_000));
    refreshTimer = setTimeout(() => {
      renew().catch(error => {
        if (error.status === 429 && session) {
          refreshTimer = setTimeout(() => { renew().catch(() => {}); },
            Math.min(120, Math.max(2, Number(error.retryAfter) || 10)) * 1000);
        }
      });
    }, Math.max(1000, remaining - 45_000));
  }

  function renew() {
    if (renewal) return renewal;
    const refreshToken = session?.refreshToken || stored();
    if (!refreshToken || session?.mustChangePassword) return Promise.reject(new ApiError(401));
    const current = generation;
    const flight = send(auth + "/refresh", { method: "POST", body: { refreshToken } })
      .then(result => {
        if (generation !== current) throw new ApiError(401);
        accept(result.data);
        return session;
      })
      .catch(error => {
        if (generation === current && error.status !== 429) {
          clear();
          onSessionEnded("No pudimos renovar tu sesión. Vuelve a iniciar sesión.");
        }
        throw error;
      })
      .finally(() => { if (renewal === flight) renewal = undefined; });
    renewal = flight;
    return flight;
  }

  async function request(path, options) {
    const current = generation;
    const token = session?.accessToken;
    if (!token) throw new ApiError(401);
    try {
      return await send(path, { ...options, token });
    } catch (error) {
      if (options?.signal?.aborted || generation !== current || error.status !== 401 || session?.mustChangePassword || !session) throw error;
      if (session.accessToken === token) await renew();
      if (generation !== current || !session) throw new ApiError(401);
      if (options?.method && options.method !== "GET") {
        throw new Error("Se renovó tu sesión. Revisa el estado y vuelve a confirmar la acción si hace falta.");
      }
      return send(path, { ...options, token: session.accessToken });
    }
  }

  return {
    async login(body) {
      clear();
      const current = generation;
      const result = await send(auth + "/login", { method: "POST", body });
      if (generation !== current) throw new ApiError(401);
      accept(result.data);
      return session;
    },
    async restore() {
      return stored() ? renew() : null;
    },
    request,
    async logout(all = false) {
      await request(auth + (all ? "/logout-all" : "/logout"), { method: "POST" });
      clear();
    },
    refresh: renew,
    sessionId() {
      try {
        const payload = session.accessToken.split(".")[1];
        return String(JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).sid ?? "");
      } catch {
        return "";
      }
    },
    clear
  };
}
