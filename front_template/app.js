import { createTableKit } from "./js/ui/table.js";
import { captions, statuses, auditAction } from "./js/core/presentation.js";
import { icon } from "./js/ui/icon.js";
import { node,button,initials,pageHeader,section,skeleton,empty } from "./js/ui/components.js";
import { control,readFields,showPassword,formFields,fieldErrors } from "./js/ui/forms.js";
import { tabs } from "./js/ui/tabs.js";
import { readRoute,navigate } from "./js/core/router.js";
import { setupPalette } from "./js/ui/palette.js";
import { mountWizard } from "./js/ui/wizard.js";
import { listFilters } from "./js/ui/list-filters.js";
import { permissionMatrix } from "./js/ui/permission-matrix.js";
import { OPERATIONS } from "./operations.js";
import { createClient } from "./api.js";

const operationByKey = new Map(OPERATIONS.map(item => [item.key, item]));
const $ = selector => document.querySelector(selector);
const stage = $("#main-content");
const feedback = $("#feedback");
const loginForm = $("#login-form");
const dialog = $("#confirm-dialog");
let accountRequest;
let drawerLauncher;
const api = createClient(message => returnToLogin(message, true),
  requiresChange => notify(requiresChange ? "La sesión temporal está por vencer. Cambia la contraseña para continuar."
    : "El acceso está por vencer. Estamos renovando tu sesión.", false, true));
const modules = {
  summary: ["Resumen", "", "Supervisa el acceso y la actividad de seguridad."],
  account: ["Mi cuenta", "◎", "Consulta tu perfil, tus roles y tus permisos."],
  sessions: ["Mis sesiones", "◴", "Consulta los dispositivos conectados y revoca sesiones."],
  users: ["Usuarios", "◉", "Gestiona cuentas, roles asignados y sesiones."],
  roles: ["Roles", "◇", "Gestiona los roles y sus permisos asociados."],
  permissions: ["Permisos", "▦", "Consulta y administra el catálogo de permisos."],
  audit: ["Auditoría", "≡", "Consulta eventos de seguridad y descarga registros."]
};
const destructive = /^(DELETE )|\/(restore|unlock|force-password-change|status|logout-all)$|^PUT .*\/(roles|permissions)$/;
const timeFormatter = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" });
const ownSessionKeys = [
  "GET /api/v1/auth/sessions", "DELETE /api/v1/auth/sessions/{id}", "POST /api/v1/auth/logout-all"
];
const { table, showMenu, closeMenu } = createTableKit({ display, sessionId: () => api.sessionId(), timeFormatter });
let account;
let restricted = false;
let area = "account";
let generation = 0;
let noticeTimer;

function notify(message, error = false, warning = false) {
  clearTimeout(noticeTimer);
  feedback.textContent = message;
  feedback.classList.toggle("error", error);
  feedback.classList.toggle("warning", warning);
  feedback.hidden = false;
  noticeTimer = setTimeout(() => { feedback.hidden = true; }, 7500);
}

function errorText(error) {
  const fields = Object.keys(error.fields || {}).map(key => "Revisa el campo " + (captions[key] || key) + ".");
  return [error.message, ...fields, error.retryAfter && "Reintenta en " + error.retryAfter + " s."].filter(Boolean).join(" ");
}

function returnToLogin(message = "", error = false) {
  generation++;
  api.clear();
  account = undefined;
  accountRequest = undefined;
  restricted = false;
  area = "account";
  $("#workspace").hidden = true;
  $("#login-view").hidden = false;
  loginForm.elements.password.type = "password";
  $("#login-toggle").textContent = "Mostrar";
  $("#login-toggle").setAttribute("aria-pressed","false");
  feedback.hidden = true;
  viewVersion++;
  filters.clear();
  listRequest?.abort();
  dashboardRequest?.abort();
  history.replaceState(null,"",location.pathname+location.search);
  delete drawer.dataset.busy;
  if (drawer.open) drawer.close();
  if (dialog.open) dialog.close();
  if ($("#command-dialog").open) $("#command-dialog").close();
  closeMenu();
  stage.replaceChildren();
  loginForm.reset();
  $("#login-error").classList.toggle("error", error);
  $("#login-error").textContent = message;
  $("#login-error").hidden = !message;
  loginForm.elements.identifier.focus();
}

async function loadAccount() {
  if (!accountRequest) {
    const current = generation;
    const pending = api.request("/api/v1/auth/me").then(response => {
      if (current === generation) account = response.data;
    }).finally(() => { if (accountRequest === pending) accountRequest = undefined; });
    accountRequest = pending;
  }
  return accountRequest;
}

function allowed(operation) {
  if (restricted) return operation.key === "POST /api/v1/auth/change-password";
  if (!account) return false;
  return (!operation.superOnly || account.roles.includes("SUPER_ADMIN"))
    && operation.permissions.every(permission => account.permissions.includes(permission));
}

function operationsFor(group) {
  if (group === "sessions") return ownSessionKeys.map(key => operationByKey.get(key)).filter(allowed);
  return OPERATIONS.filter(operation => {
    if (group === "users" && operation.key === "POST /api/v1/auth/register") return allowed(operation);
    return operation.group === group && allowed(operation);
  });
}


async function confirmAction(message) {
  const active = document.activeElement;
  const restoreDrawer = drawer.open;
  const version = drawerVersion;
  if (restoreDrawer) {
    drawer.dataset.suspended = "true";
    drawer.close();
  }
  $("#confirm-message").textContent = message;
  dialog.returnValue = "cancel";
  dialog.showModal();
  const confirmed = await new Promise(resolve => dialog.addEventListener("close",
    () => resolve(dialog.returnValue === "confirm"), { once: true }));
  if (restoreDrawer) {
    delete drawer.dataset.suspended;
    if (version === drawerVersion && (account || restricted)) drawer.showModal();
  }
  if (active?.isConnected) active.focus({preventScroll:true});
  return confirmed;
}

function display(key, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "string") {
    if (key === "metadata" && value.trim().startsWith("{")) {
      try { return display(key,JSON.parse(value)); } catch {}
    }
    if (/^\d{4}-\d\d-\d\dT/.test(value) && !Number.isNaN(Date.parse(value))) return timeFormatter.format(new Date(value));
    if (key === "action") return auditAction(value);
    if (key === "status" || key === "result") return statuses[value] || value;
    return value;
  }
  if (Array.isArray(value)) return value.map(item => display("", item)).join(", ") || "—";
  if (typeof value === "object") return Object.entries(value).map(([name,item]) => (captions[name] || name) + ": " + display(name,item)).join(" · ") || "—";
  return String(value);
}

function download(data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = node("a");
  link.href = url;
  link.download = "auditoria-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const drawer = $("#detail-drawer");
const modulesByPermission = {USER:"Usuarios", ROLE:"Roles", PERMISSION:"Permisos", SESSION:"Sesiones", AUDIT:"Auditoría"};
const lists = {
  users: { key:"GET /api/v1/users", cols:["username","email","status","lastLoginAt","createdAt"], create:"POST /api/v1/auth/register", label:"Nuevo usuario" },
  roles: { key:"GET /api/v1/roles", cols:["name","code","description","active","protectedResource"], create:"POST /api/v1/roles", label:"Nuevo rol" },
  permissions: { key:"GET /api/v1/permissions", cols:["name","code","module","active"], create:"POST /api/v1/permissions", label:"Nuevo permiso" },
  audit: { key:"GET /api/v1/audit", cols:["createdAt","action","resourceType","actorUserId","result","ipAddress"], create:"GET /api/v1/audit/export", label:"Exportar JSON" },
  sessions: { key:"GET /api/v1/auth/sessions", cols:["userAgent","ipAddress","lastActivityAt","createdAt","expiresAt"] }
};
const by = key => operationByKey.get(key);
const can = key => Boolean(by(key) && allowed(by(key)));
const filters = new Map();
let viewVersion = 0;
let drawerVersion = 0;
let drawerSecret;
const go = (key, values = filters.get(key)) => {
  navigate(key, values);
  void renderRoute();
};
let listRequest;
let dashboardRequest;
let routeSequence = 0;
async function renderRoute({ sync = true } = {}) {
  const current = ++routeSequence;
  if (!account && !restricted) return;
  const target = readRoute();
  if (target.known) filters.set(target.view, target.filters);
  await render(target.view, { sync });
  if (current === routeSequence && !drawer.open) stage.focus({preventScroll:true});
}
addEventListener("hashchange", async () => {
  if (drawer.open) {
    await closeDrawer();
    if (drawer.open) {
      navigate(modules[area] ? area : "summary",filters.get(area),{replace:true});
      return;
    }
  }
  void renderRoute();
});
const route = (operation, values = {}) => operation.path.replace(/\{([^}]+)\}/g, (_, name) => encodeURIComponent(String(values[name])));
const numId = id => Number.isSafeInteger(Number(id)) ? Number(id) : String(id);

function buildNavigation() {
  const nav = $("#navigation");
  nav.replaceChildren();
  const groups = [["General", ["summary"]], ["Gestión de acceso", ["users","roles","permissions"]],
    ["Seguridad", ["audit"]], ["Personal", ["account","sessions"]]];
  const fragment = document.createDocumentFragment();
  for (const [name, keys] of groups) {
    const group = node("div",undefined,"nav-group");
    group.append(node("p",name,"nav-label"));
    for (const key of keys) {
      if ((restricted && key !== "account") || (!["account","summary"].includes(key) && !operationsFor(key).length)) continue;
      const item = button("", () => go(key), "ghost");
      const label = modules[key][0];
      item.className = "nav-button";
      item.title = label;
      item.setAttribute("aria-label",label);
      item.append(icon(key,19),node("span",label));
      if (area === key) item.setAttribute("aria-current","page");
      group.append(item);
    }
    if (group.children.length > 1) fragment.append(group);
  }
  nav.append(fragment);
  $("#search-toggle").hidden = restricted;
  const user = account?.user;
  $("#initials").textContent = initials(user);
}

function detailList(data, fields = Object.keys(data)) {
  const details = node("dl", undefined, "account-details");
  for (const key of fields) details.append(node("dt", captions[key] || key), node("dd", display(key, data[key])));
  return details;
}

function permissionsPanel(values, sources = {}) {
  const root = node("div");
  const label = node("label","Buscar permiso");
  const search = node("input");
  search.type = "search";
  search.placeholder = "Ej. USER_READ";
  label.append(search);
  const list = node("div", undefined, "permissions-list");
  root.append(label, list);
  function update() {
    list.replaceChildren();
    const groups = new Map();
    for (const code of [...new Set(values)].sort()) {
      if (!code.toLowerCase().includes(search.value.trim().toLowerCase())) continue;
      const key = code.split("_")[0];
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(code);
    }
    if (!groups.size) list.append(node("p", "Sin permisos para mostrar.", "help"));
    for (const [key, codes] of groups) {
      const group = node("details");
      group.open = Boolean(search.value);
      group.append(node("summary", (modulesByPermission[key] || key) + " · " + codes.length));
      const items = node("ul");
      for (const code of codes) {
        const item = node("li", code);
        if (sources[code]?.length) item.append(node("span", " · " + sources[code].join(", "), "help"));
        items.append(item);
      }
      group.append(items);
      list.append(group);
    }
  }
  search.addEventListener("input", update);
  update();
  return root;
}

function accountPage() {
  const layout = node("div", undefined, "panel-grid");
  const left = node("div", undefined, "form-stack");
  const profile = section("Perfil");
  const identity = node("div", undefined, "profile-summary");
  const avatar = node("span", initials(account.user), "avatar large");
  const name = node("div");
  name.append(node("strong", [account.user.firstName, account.user.lastName].filter(Boolean).join(" ")), node("p", account.user.username, "help"));
  identity.append(avatar, name);
  profile.append(identity, detailList(account.user, ["email","phone","status","lastLoginAt"]));
  const security = section("Seguridad");
  const controls = node("div", undefined, "actions");
  controls.append(button("Cambiar contraseña", () => actionForm("POST /api/v1/auth/change-password"), "primary"),
    button("Cerrar todas las sesiones", () => void logoutEverywhere(), "danger"));
  if (can("PUT /api/v1/users/{id}")) {
    profile.append(button("Editar perfil",()=>actionForm("PUT /api/v1/users/{id}",{id:account.user.id},account.user)));
  }
  security.append(controls);
  left.append(profile, security);
  const grants = section("Acceso efectivo");
  const roles = node("div", undefined, "chips");
  for (const role of account.roles) roles.append(node("span", role, "chip"));
  grants.append(node("p", account.roles.length ? "Roles asignados" : "Sin roles asignados.", "help"), roles, permissionsPanel(account.permissions));
  layout.append(left, grants);
  stage.append(pageHeader("Mi cuenta", modules.account[2]), layout);
  const details = node("details",undefined,"technical");
  details.append(node("summary","Acciones de sesión"));
  details.append(button("Renovar sesión",async ()=> {
    try { await api.refresh(); notify("Sesión renovada."); }
    catch (error) { if (account) notify(errorText(error),true); }
  },"ghost"));
  stage.append(details);
}

async function render(group, { sync = true } = {}) {
  closeMenu();
  listRequest?.abort();
  dashboardRequest?.abort();
  const current = ++viewVersion;
  if (sync && !restricted) {
    try { await loadAccount(); }
    catch (error) { if (account) notify(errorText(error), true); }
  }
  if (current !== viewVersion || (!account && !restricted)) return;
  const known = Object.hasOwn(modules, group);
  const permitted = group === "account" || group === "summary" || operationsFor(group).length > 0;
  area = known ? group : "missing";
  $("#breadcrumb").textContent = restricted ? "Primer inicio de sesión" : modules[area]?.[0] || "Página no encontrada";
  setMobileMenu(false);
  $("#account-menu").title = account ? "Cuenta de " + account.user.username : "Menú de cuenta";
  buildNavigation();
  stage.replaceChildren();
  if (restricted) {
    stage.append(pageHeader("Activa tu cuenta", "Paso 1 de 1 · Cambia la contraseña temporal para continuar."),
      empty("Protege tu cuenta", "Conserva la nueva contraseña para iniciar sesión después del cambio.",
        button("Cambiar contraseña", () => actionForm("POST /api/v1/auth/change-password"), "primary")));
    return;
  }
  if (!known || !permitted) {
    stage.append(pageHeader(known ? "Acceso restringido" : "Página no encontrada",
      known ? "Tu cuenta no tiene permisos para este módulo." : "Revisa la dirección o vuelve al resumen."),
      empty(known ? "403" : "404", "Puedes volver al resumen de tu cuenta.", button("Ir al resumen", () => go("summary"), "primary")));
    return;
  }
  if (area === "account") accountPage();
  else if (area === "summary") {
    stage.append(skeleton());
    const { dashboard } = await import("./js/features/dashboard.js");
    if (current !== viewVersion) return;
    stage.replaceChildren();
    dashboardRequest = new AbortController();
    dashboard(stage,{
      api, can, go, signal:dashboardRequest.signal,
      openEvent: event => void openDetails("audit",event),
      refresh: () => void renderRoute(),
      ui:{node,button,pageHeader,empty,skeleton,display}
    });
  } else listPage(area);
}

function listPage(name) {
  const config = lists[name];
  const operation = by(config.key);
  const create = config.create && can(config.create) ? button(config.label, () => {
    if (name === "users") void newUser();
    else if (name === "audit") void exportAudit(filters.get("audit") || {});
    else actionForm(config.create);
  }, "primary") : null;
  if (create) create.prepend(icon(name === "audit" ? "download" : "plus",17));
  const actions = node("div",undefined,"actions list-actions");
  const more = technical(name);
  if (more) actions.append(more);
  if (create) actions.append(create);
  stage.append(pageHeader(modules[name][0], modules[name][2], actions.childElementCount ? actions : null));
  if (can(config.key)) {
    const collection = node("section",undefined,"collection");
    collection.setAttribute("aria-label","Listado de " + modules[name][0].toLowerCase());
    const region = node("div",undefined,"list-results");
    const previous = filters.get(name) || {};
    const form = listFilters(name,operation,previous,values => {
      filters.set(name,values);
      navigate(name,values);
      void loadRows(name,region,values);
    },message => notify(message,true));
    collection.append(form,region);
    stage.append(collection);
    void loadRows(name,region,previous);
  } else {
    const card = section("Acciones disponibles");
    for (const item of operationsFor(name)) card.append(button(item.name, () => actionForm(item.key)));
    stage.append(card);
  }
}

function technical(name) {
  const options = operationsFor(name)
    .filter(operation => ![lists[name].key,lists[name].create,"POST /api/v1/users"].includes(operation.key))
    .map(operation => [operation.name, () => {
      if (operation.key === "POST /api/v1/auth/logout-all") void logoutEverywhere();
      else actionForm(operation.key);
    }]);
  if (!options.length) return null;
  const trigger = button("Más acciones",() => showMenu(trigger,options),"secondary");
  trigger.setAttribute("aria-expanded","false");
  trigger.prepend(icon("more",17));
  return trigger;
}

async function loadRows(name, region, values, focusPage) {
  const config = lists[name];
  listRequest?.abort();
  const controller = listRequest = new AbortController();
  region.setAttribute("aria-busy","true");
  if (region.firstElementChild?.classList.contains("table-card")) {
    region.firstElementChild.inert = true;
  } else region.replaceChildren(skeleton());
  try {
    const result = await api.request(by(config.key).path + query(values),{signal:controller.signal});
    if (!region.isConnected || controller.signal.aborted) return;
    const card = node("section", undefined, "card table-card");
    if (result.data.length) {
      table(card, result.data, config.cols, {
        open: name === "sessions" ? null : row => void openDetails(name, row),
        actions: row => rowActions(name,row)
      });
    } else {
      const filtered = Object.keys(values).some(key => !["page","size","sort"].includes(key));
      const call = filtered
        ? button("Limpiar filtros", () => go(name,{}))
        : config.create && can(config.create) && name !== "audit"
          ? button(config.label, () => name === "users" ? void newUser() : actionForm(config.create), "primary")
          : null;
      card.append(empty("Sin resultados", filtered ? "Prueba con otros criterios." : "Todavía no hay registros para mostrar.", call));
    }
    pager(card, result.pagination, page => {
      const next = {...values, page};
      const direction = document.activeElement?.dataset.pageStep;
      filters.set(name,next);
      navigate(name,next);
      void loadRows(name,region,next,direction);
    });
    region.replaceChildren(card);
    if (focusPage && document.activeElement === document.body) {
      const available = Array.from(card.querySelectorAll("[data-page-step]:enabled"));
      (available.find(control => control.dataset.pageStep === focusPage) || available[0])?.focus();
    }
  } catch (error) {
    if (region.isConnected && !controller.signal.aborted) region.replaceChildren(empty("No pudimos cargar el listado",
      errorText(error), button("Reintentar", () => void loadRows(name,region,values))));
  } finally {
    if (!controller.signal.aborted) region.removeAttribute("aria-busy");
  }
}

function query(values) {
  const params = new URLSearchParams();
  for (const [key,value] of Object.entries(values)) if (value !== undefined && value !== "" && value !== null) params.set(key,value);
  return params.size ? "?" + params : "";
}

function pager(target, paging, change) {
  if (!paging) return;
  const footer = node("div", undefined, "table-footer");
  const nav = node("div", undefined, "pagination");
  const prev = button("", () => change(paging.page - 1), "secondary icon-button");
  const next = button("", () => change(paging.page + 1), "secondary icon-button");
  prev.append(icon("previous",17));
  next.append(icon("next",17));
  prev.setAttribute("aria-label","Página anterior");
  next.setAttribute("aria-label","Página siguiente");
  prev.dataset.pageStep = "previous";
  next.dataset.pageStep = "next";
  prev.disabled = paging.first;
  next.disabled = paging.last;
  const position = node("span",(paging.page + 1) + " / " + Math.max(1,paging.totalPages),"page-position");
  position.setAttribute("aria-label","Página " + (paging.page + 1) + " de " + Math.max(1,paging.totalPages));
  nav.append(prev,position,next);
  const number = new Intl.NumberFormat("es-CO").format(paging.totalElements);
  const total = node("span",number + (paging.totalElements === 1 ? " registro" : " registros"),"help");
  footer.append(total,nav);
  target.append(footer);
}

function rowActions(name,row) {
  const id = row.id;
  if (name === "sessions") return can("DELETE /api/v1/auth/sessions/{id}") ? [
    ["Revocar", () => void revokeSession(id)]
  ] : [];
  const options = [["Ver detalle", () => void openDetails(name,row)]];
  const add = (label,key,run) => { if (can(key)) options.push([label,run || (() => actionForm(key,{id},row))]); };
  if (name === "users") {
    if (row.status === "DELETED") {
      add("Restaurar usuario","POST /api/v1/users/{id}/restore");
      return options;
    }
    add("Editar","PUT /api/v1/users/{id}");
    add("Cambiar estado","PATCH /api/v1/users/{id}/status");
    if (row.status === "LOCKED") add("Desbloquear","POST /api/v1/users/{id}/unlock");
    add("Exigir cambio de contraseña","POST /api/v1/users/{id}/force-password-change");
    add("Roles","GET /api/v1/users/{id}/roles",() => void openDetails(name,row,"Roles"));
    add("Sesiones","GET /api/v1/users/{id}/sessions",() => void openDetails(name,row,"Sesiones"));
    add("Eliminar","DELETE /api/v1/users/{id}");
  }
  if (["roles","permissions"].includes(name) && !row.protectedResource) {
    add("Editar","PUT /api/v1/"+name+"/{id}");
    add("Cambiar estado","PATCH /api/v1/"+name+"/{id}/status");
    add("Eliminar","DELETE /api/v1/"+name+"/{id}");
  }
  if (name === "roles") {
    add("Permisos","GET /api/v1/roles/{id}/permissions",() => void openDetails(name,row,"Permisos"));
    add("Usuarios","GET /api/v1/roles/{id}/users",() => void openDetails(name,row,"Usuarios"));
  }
  if (name === "permissions") add("Roles","GET /api/v1/permissions/{id}/roles",() => void openDetails(name,row,"Roles"));
  return options;
}

async function closeDrawer() {
  if (drawer.dataset.busy === "true") return;
  if (drawer.dataset.dirty === "true" && !await confirmAction("Hay cambios pendientes. ¿Quieres descartarlos?")) return;
  delete drawer.dataset.dirty;
  drawer.close();
}

function drawerView(title, text = "", mode = "drawer") {
  closeMenu();
  drawerSecret = undefined;
  drawer.className = "drawer" + (mode === "drawer" ? "" : " " + mode);
  if (!drawer.open) drawerLauncher = document.activeElement;
  delete drawer.dataset.dirty;
  const version = ++drawerVersion;
  const root = node("div",undefined,"drawer-inner");
  const header = node("div",undefined,"drawer-header");
  const copy = node("div");
  const heading = node("h2",title);
  heading.id = "drawer-title";
  copy.append(heading);
  if (text) copy.append(node("p",text));
  const close = button("Cerrar", () => void closeDrawer(), "ghost");
  close.setAttribute("aria-label","Cerrar panel");
  header.append(copy,close);
  const content = node("div",undefined,"drawer-body");
  root.append(header,content);
  drawer.replaceChildren(root);
  if (!drawer.open) drawer.showModal();
  else close.focus();
  return {content, active: () => drawer.open && drawerVersion === version};
}
drawer.addEventListener("cancel", event => { event.preventDefault(); void closeDrawer(); });
drawer.addEventListener("close", () => {
  if (drawer.open || drawer.dataset.suspended === "true") return;
  drawerVersion++;
  delete drawer.dataset.dirty;
  drawerSecret = undefined;
  drawer.replaceChildren();
  if (drawerLauncher?.isConnected) drawerLauncher.focus({preventScroll:true});
});

async function openDetails(name, row, initial) {
  const id = row.id;
  const info = name === "audit" ? "Evento de auditoría" : row.username || row.name || row.code || "Detalle";
  const subtitle = "ID " + id + (name === "audit" && row.action ? " · " + row.action : "");
  const view = drawerView(info, subtitle);
  const key = "GET /api/v1/" + name + "/{id}";
  const entries = [[name === "users" ? "Perfil" : "Detalle", async (target,live) => {
    const data = can(key) ? (await api.request(route(by(key),{id}))).data : row;
    if (!live()) return;
    target.replaceChildren(detailList(data,Object.keys(data).filter(key=>key!=="metadata")));
    if (name === "audit" && data.metadata) {
      const technical = node("details",undefined,"technical");
      technical.append(node("summary","Metadatos del evento"),node("p",display("metadata",data.metadata),"help"));
      target.append(technical);
    }
    const actions = rowActions(name,data).filter(([label]) => ["Editar","Cambiar estado","Restaurar usuario","Desbloquear","Exigir cambio de contraseña","Eliminar"].includes(label));
    if (actions.length) {
      const controls = node("div", undefined, "actions");
      for (const [label,run] of actions) controls.append(button(label,run,label==="Eliminar"?"danger":"secondary"));
      target.append(controls);
    }
  }]];
  if (name === "users") {
    entries.push(["Seguridad",(target,live) => {
      if (!live()) return;
      target.replaceChildren(detailList(row,["status","mustChangePassword","lastLoginAt"]));
      if (can("POST /api/v1/users/{id}/force-password-change") && row.status !== "DELETED") {
        target.append(button("Exigir cambio de contraseña",()=>actionForm("POST /api/v1/users/{id}/force-password-change",{id}),"danger"));
      }
    }]);
    if (can("GET /api/v1/users/{id}/roles")) entries.push(["Roles",(target,live) => userRoles(target,live,row)]);
    if (can("GET /api/v1/users/{id}/permissions")) entries.push(["Permisos",(target,live) => effectivePermissions(target,live,id)]);
    if (can("GET /api/v1/users/{id}/sessions")) entries.push(["Sesiones",(target,live) => userSessions(target,live,row)]);
    if (can("GET /api/v1/audit/user/{userId}")) entries.push(["Actividad",(target,live) => relatedTable(target,live,"GET /api/v1/audit/user/{userId}",{userId:id},lists.audit.cols)]);
  }
  if (name === "roles") {
    if (can("GET /api/v1/roles/{id}/permissions")) entries.push(["Permisos",(target,live) => rolePermissions(target,live,row)]);
    if (can("GET /api/v1/roles/{id}/users")) entries.push(["Usuarios",(target,live) => relatedTable(target,live,"GET /api/v1/roles/{id}/users",{id},lists.users.cols)]);
  }
  if (name === "permissions" && can("GET /api/v1/permissions/{id}/roles")) {
    entries.push(["Roles",(target,live) => relatedTable(target,live,"GET /api/v1/permissions/{id}/roles",{id},lists.roles.cols)]);
  }
  tabs(view.content,entries,initial,errorText);
}

async function relatedTable(target,live,key,ids,cols,page=0,actions) {
  try {
    const result = await api.request(route(by(key),ids)+query({page}));
    if (!live()) return;
    target.replaceChildren();
    if (result.data.length) table(target,result.data,cols,{actions});
    else target.append(empty("Sin registros","Todavía no hay registros asociados."));
    pager(target,result.pagination,next => void relatedTable(target,live,key,ids,cols,next,actions));
  } catch (error) {
    if (live()) target.replaceChildren(empty("No pudimos cargar los registros",errorText(error),
      button("Reintentar",() => void relatedTable(target,live,key,ids,cols,page,actions))));
  }
}

async function userSessions(target,live,row) {
  const list = node("div");
  target.replaceChildren(list);
  if (can("DELETE /api/v1/users/{id}/sessions")) {
    target.prepend(button("Revocar todas las sesiones",() => actionForm("DELETE /api/v1/users/{id}/sessions",{id:row.id}),"danger"));
  }
  await relatedTable(list,live,"GET /api/v1/users/{id}/sessions",{id:row.id},lists.sessions.cols);
}

async function fetchAll(path) {
  const rows = [];
  for (let page = 0; ; page++) {
    const result = await api.request(path + query({page,size:100}));
    rows.push(...result.data);
    if (!result.pagination || result.pagination.last) return rows;
  }
}

function roleContext() {
  const permissions = new Map();
  return {
    catalog: () => fetchAll("/api/v1/roles"),
    permissions(id) {
      if (!permissions.has(String(id))) permissions.set(String(id),
        fetchAll("/api/v1/roles/" + encodeURIComponent(id) + "/permissions").catch(error => {
          permissions.delete(String(id));
          throw error;
        }));
      return permissions.get(String(id));
    }
  };
}

async function effectivePermissions(target,live,id) {
  const effective = (await api.request("/api/v1/users/" + id + "/permissions")).data;
  if (!live()) return;
  target.replaceChildren(permissionsPanel(effective));
  if (!can("GET /api/v1/roles") || !can("GET /api/v1/users/{id}/roles")) {
    target.prepend(node("p","Para consultar el rol de origen se requiere lectura de roles.","help"));
    return;
  }
  const context = roleContext();
  const [catalog,codes] = await Promise.all([
    context.catalog(),api.request("/api/v1/users/" + id + "/roles").then(result => result.data)
  ]);
  const sources = Object.create(null);
  await Promise.all(catalog.filter(role => role.active && codes.includes(role.code)).map(async role => {
    for (const permission of await context.permissions(role.id)) {
      if (!permission.active || !effective.includes(permission.code)) continue;
      (sources[permission.code] ||= []).push(role.code);
    }
  }));
  if (live()) target.replaceChildren(permissionsPanel(effective,sources));
}

function roleChoices(catalog, selected, disabled = new Set()) {
  const group = node("fieldset",undefined,"choice-group");
  group.append(node("legend","Roles"));
  for (const role of catalog) {
    const label = node("label");
    const box = node("input");
    box.type = "checkbox";
    box.value = role.id;
    box.checked = selected.has(String(role.id));
    box.disabled = disabled.has(String(role.id));
    label.append(box, node("span", role.name + " · " + role.code + (box.disabled ? " (sin autorización para asignar)" : "")));
    group.append(label);
  }
  return group;
}

async function delegableRoles(context,catalog) {
  if (account.roles.includes("SUPER_ADMIN")) return new Set();
  const disabled = new Set();
  await Promise.all(catalog.map(async role => {
    if (role.code === "SUPER_ADMIN" || (await context.permissions(role.id)).some(p => !account.permissions.includes(p.code))) disabled.add(String(role.id));
  }));
  return disabled;
}

async function userRoles(target,live,row) {
  const codes = (await api.request("/api/v1/users/" + row.id + "/roles")).data;
  if (!live()) return;
  const summary = node("div",undefined,"chips");
  for (const code of codes) summary.append(node("span",code,"chip"));
  target.replaceChildren(summary);
  if (!can("POST /api/v1/users/{id}/roles/{roleId}") || !can("GET /api/v1/roles") || row.status === "DELETED") return;
  const context = roleContext();
  const catalog = (await context.catalog()).filter(role => role.active);
  const disabled = await delegableRoles(context,catalog);
  if (!live()) return;
  const original = new Set(catalog.filter(role => codes.includes(role.code)).map(role => String(role.id)));
  const group = roleChoices(catalog,original,disabled);
  target.append(group,node("p","Los cambios se aplican a los roles activos seleccionados.","help"));
  const save = button("Guardar roles",async () => {
    const boxes = [...group.querySelectorAll("input:not(:disabled)")];
    const changed = boxes.filter(box => box.checked !== original.has(box.value));
    if (!changed.length || !await confirmAction("Se actualizarán los roles activos de esta cuenta. ¿Continuar?")) return;
    save.disabled = true;
    try {
      for (const box of changed) {
        await api.request("/api/v1/users/" + row.id + "/roles/" + box.value,{method:box.checked?"POST":"DELETE"});
        if (box.checked) original.add(box.value); else original.delete(box.value);
      }
      await loadAccount();
      if (account) buildNavigation();
      notify("Roles actualizados.");
      if (live()) await userRoles(target,live,row);
    } catch (error) {
      if (live()) notify("Se guardaron los cambios confirmados hasta el error. Reintenta los pendientes. " + errorText(error),true);
    } finally { save.disabled = false; }
  },"primary");
  target.append(save);
}

async function rolePermissions(target,live,row) {
  const context = roleContext();
  const assigned = await context.permissions(row.id);
  if (!live()) return;
  if (!can("PUT /api/v1/roles/{id}/permissions") || !can("GET /api/v1/permissions") || row.protectedResource) {
    target.replaceChildren(permissionsPanel(assigned.map(permission => permission.code)));
    return;
  }
  const catalog = await fetchAll("/api/v1/permissions");
  if (!live()) return;
  const disabled = new Set(account.roles.includes("SUPER_ADMIN") ? []
    : catalog.filter(permission => !account.permissions.includes(permission.code)).map(permission => String(permission.id)));
  const choice = permissionMatrix(catalog,new Set(assigned.map(permission => String(permission.id))),disabled,{node,labels:modulesByPermission});
  const save = button("Guardar permisos",async () => {
    if (!await confirmAction("Los permisos seleccionados reemplazarán el conjunto actual de este rol. ¿Continuar?")) return;
    save.disabled = true;
    try {
      await api.request("/api/v1/roles/" + row.id + "/permissions",{method:"PUT",body:{ids:choice.ids().map(numId)}});
      await loadAccount();
      if (account) buildNavigation();
      notify("Permisos actualizados.");
    } catch (error) { notify(errorText(error),true); }
    finally { save.disabled=false; }
  },"primary");
  target.replaceChildren(choice.root,save);
}

async function revokeSession(id) {
  const current = String(id) === api.sessionId();
  if (!await confirmAction(current ? "Se cerrará esta sesión y tendrás que iniciar sesión de nuevo." : "Este dispositivo perderá acceso de inmediato.")) return;
  try {
    await api.request("/api/v1/auth/sessions/" + encodeURIComponent(id),{method:"DELETE"});
    if (current) returnToLogin("Esta sesión fue revocada.");
    else { notify("Sesión revocada."); go("sessions"); }
  } catch (error) { if (account) notify(errorText(error),true); }
}

async function logoutEverywhere() {
  if (!await confirmAction("Se cerrará tu sesión en todos los dispositivos, incluido este.")) return;
  try { await api.logout(true); returnToLogin("Se cerraron todas tus sesiones."); }
  catch (error) { if (account || restricted) notify(errorText(error),true); }
}

async function exportAudit(values) {
  const keys = new Set(by("GET /api/v1/audit/export").params.map(field => field.name));
  const filtered = Object.fromEntries(Object.entries(values).filter(([key])=>keys.has(key)));
  try {
    const result = await api.request("/api/v1/audit/export"+query(filtered));
    download(result.data);
    notify(result.data?.truncated ? "Exportación descargada. El resultado alcanzó el límite." : "Exportación descargada.");
  } catch (error) { notify(errorText(error),true); }
}

const consequences = [
  [/force-password-change$/, "La persona tendrá que cambiar su contraseña al entrar y sus sesiones se cerrarán."],
  [/\/restore$/, "La cuenta se restaurará como inactiva. Podrás activarla desde su detalle."],
  [/\/unlock$/, "Se levantará el bloqueo temporal de la cuenta."],
  [/\/status$/, "El cambio se aplicará de inmediato. Los accesos afectados podrían quedar restringidos."],
  [/^DELETE .*\/sessions$/, "Se revocarán todas las sesiones de este usuario."],
  [/^DELETE .*\/(roles|permissions)\/\{[^}]+\}$/, "Se retirará la asignación seleccionada."],
  [/^DELETE /, "El recurso dejará de estar disponible."],
  [/^PUT /, "Las asignaciones seleccionadas reemplazarán las actuales."]
];

function actionForm(key,ids={},current={}) {
  if (!can(key)) return;
  if (key === "POST /api/v1/auth/register" || key === "POST /api/v1/users") return void newUser(key);
  if (key === "POST /api/v1/auth/logout-all") return void logoutEverywhere();
  if (key === "DELETE /api/v1/auth/sessions/{id}" && ids.id) return void revokeSession(ids.id);
  const operation = by(key);
  const view = drawerView(operation.name, "Completa los datos necesarios para esta acción.", "modal-medium");
  const {form,error}=formFields(operation,ids,current);
  const submit=node("button",operation.method === "GET" ? "Consultar" : operation.name,"button primary");
  submit.type="submit";
  form.append(submit);
  const out=node("div");
  out.setAttribute("aria-live","polite");
  if (operation.params.length || operation.body.length || operation.method !== "GET") view.content.append(form);
  view.content.append(out);
  if (key === "DELETE /api/v1/permissions/{id}" && ids.id && can("GET /api/v1/permissions/{id}/roles")) {
    api.request("/api/v1/permissions/" + encodeURIComponent(ids.id) + "/roles?size=1").then(result=>{
      if (view.active()) view.content.prepend(node("p", "Roles asociados: " + (result.pagination?.totalElements ?? result.data.length) + ". El servidor comprueba las dependencias antes de eliminar.", "notice warning"));
    }).catch(()=>{});
  }
  if (operation.method !== "GET") form.addEventListener("input",()=>{ drawer.dataset.dirty = "true"; });
  let busy=false;
  async function execute() {
    if (busy || !form.reportValidity()) return;
    busy=true;
    submit.disabled=true;
    error.hidden=true;
    drawer.dataset.busy="true";
    try {
      const args=readFields(form,operation);
      const dangerous = destructive.test(key);
      if (dangerous && !await confirmAction(consequences.find(([re])=>re.test(key))?.[1] || "Se aplicará el cambio solicitado.")) return;
      const result=await api.request(args.path,{method:operation.method,body:args.body});
      if (key === "POST /api/v1/auth/change-password") return returnToLogin("Contraseña actualizada. Inicia sesión de nuevo.");
      if (!view.active()) return;
      if (key === "GET /api/v1/audit/export") download(result.data);
      if (operation.method === "GET") return genericResult(out,result,operation,form,execute);
      delete drawer.dataset.dirty;
      drawer.close();
      notify("Cambios guardados.");
      go(area);
    } catch(errorValue) {
      if (view.active()) fieldErrors(form,errorValue,error);
    } finally { busy=false;submit.disabled=false; delete drawer.dataset.busy; }
  }
  form.addEventListener("submit",event=>{event.preventDefault();void execute();});
  if (!operation.params.length && !operation.body.length && operation.method === "GET") void execute();
}

function genericResult(out,result,operation,form,execute) {
  out.replaceChildren();
  const data=result?.data;
  const rows=Array.isArray(data) ? data : Array.isArray(data?.entries) ? data.entries : undefined;
  if (rows && rows.length && typeof rows[0] === "object") table(out,rows,Object.keys(rows[0]));
  else if (rows) out.append(rows.length ? permissionsPanel(rows.map(String)) : empty("Sin registros","La consulta no devolvió datos."));
  else if (data && typeof data === "object") out.append(detailList(data));
  else out.append(node("p",display("",data),"help"));
  pager(out,result?.pagination,page => {
    const input=form.elements.namedItem("query:page");
    if (input) { input.value=page; void execute(); }
  });
}

async function newUser(key="POST /api/v1/auth/register") {
  if (!can(key)) return;
  const operation=by(key);
  const view=drawerView("Nuevo usuario","Configura los datos y el acceso de la cuenta.", "modal-wide");
  view.content.append(skeleton());
  const context=roleContext();
  try {
    const catalog=(await context.catalog()).filter(role=>role.active);
    if (!view.active()) return;
    const defaultRole=catalog.find(role=>role.code === "USER");
    if (!defaultRole) throw new Error("El rol activo USER no está disponible.");
    const selected=new Set([String(defaultRole.id)]);
    const allowedAssignment=can("PUT /api/v1/users/{id}/roles");
    const disabled=allowedAssignment ? await delegableRoles(context,catalog) : new Set(catalog.map(role=>String(role.id)));
    if (!view.active()) return;
    const {form,error}=formFields(operation);
    const assignment=roleChoices(catalog,selected,disabled);
    const preview=section("Vista previa de permisos");
    const previewBody=node("div");
    previewBody.setAttribute("aria-live","polite");
    preview.append(previewBody);
    const must=node("label",undefined,"checkline");
    const checkbox=node("input");
    checkbox.type="checkbox";
    checkbox.checked=true;
    checkbox.disabled=true;
    must.append(checkbox,node("span","Exigir cambio de contraseña en el primer inicio de sesión"));
    const help=node("p","El backend exige el cambio inicial y asigna permisos mediante roles RBAC.","help");
    const submit=node("button","Crear usuario","button primary");
    submit.type="submit";
    const personal = node("section",undefined,"wizard-panel");
    const credentials = node("section",undefined,"wizard-panel");
    const access = node("section",undefined,"wizard-panel");
    const review = node("section",undefined,"wizard-panel");
    personal.append(node("h3","Información personal"));
    credentials.append(node("h3","Credenciales y seguridad"));
    access.append(node("h3","Roles y permisos"));
    review.append(node("h3","Revisa el alta"));
    const detailsGrid = node("div",undefined,"form-grid");
    const passwordGrid = node("div",undefined,"form-grid");
    for (const label of [...form.querySelector(".form-grid").children]) {
      const name = label.querySelector("input,select")?.name;
      (["body:password","body:confirmation"].includes(name) ? passwordGrid : detailsGrid).append(label);
    }
    form.querySelector(".form-grid").remove();
    personal.append(detailsGrid);
    credentials.append(passwordGrid, form.querySelector(".password-meter"), form.querySelector("#password-check"), must, help);
    const generate = button("Generar contraseña temporal", () => {
      const random = crypto.getRandomValues(new Uint8Array(24));
      const value = Array.from(random,n=>n.toString(16).padStart(2,"0")).join("") + "Aa9!";
      for (const name of ["body:password","body:confirmation"]) {
        const input = form.elements.namedItem(name);
        input.value = value;
        input.dispatchEvent(new Event("input",{bubbles:true}));
      }
    },"secondary");
    credentials.append(generate);
    const roleSearch = node("input");
    roleSearch.type = "search";
    roleSearch.placeholder = "Filtrar por nombre o código";
    const roleSearchLabel = node("label","Buscar roles");
    roleSearchLabel.append(roleSearch);
    roleSearch.addEventListener("input",()=> {
      const needle=roleSearch.value.trim().toLowerCase();
      for (const option of assignment.querySelectorAll("label")) option.hidden=!option.textContent.toLowerCase().includes(needle);
    });
    access.append(roleSearchLabel,assignment,preview);
    const reviewBody = node("div",undefined,"form-stack");
    review.append(reviewBody);
    form.append(submit);
    view.content.replaceChildren(form);
    form.addEventListener("input",()=>{ drawer.dataset.dirty="true"; });
    let grantsReady = false;
    let currentPreview = [];
    const wizard = mountWizard(form,[{label:"Datos",panel:personal},{label:"Seguridad",panel:credentials},
      {label:"Acceso",panel:access},{label:"Revisión",panel:review}],{
      canAdvance(index) {
        if (index !== 2 || grantsReady) return true;
        notify("Espera a que se confirme la vista previa de permisos.",true);
        return false;
      },
      onReview() {
        let body;
        try { body=readFields(form,operation).body; }
        catch (errorValue) { fieldErrors(form,errorValue,error); return; }
        error.hidden=true;
        const ids=[...assignment.querySelectorAll("input:checked")].map(box=>box.value);
        const chosen=catalog.filter(role=>ids.includes(String(role.id)));
        reviewBody.replaceChildren(detailList({firstName:body.firstName,lastName:body.lastName,username:body.username,email:body.email,phone:body.phone,status:"ACTIVE",mustChangePassword:true}),
          node("h3","Roles seleccionados"),node("p",chosen.map(role=>role.code).join(", ")||"Sin roles"),
          node("h3","Permisos previstos"),permissionsPanel(currentPreview));
      }
    });
    for (const label of assignment.querySelectorAll("label")) {
      const role=catalog.find(r=>String(r.id)===label.querySelector("input").value);
      const metadata=node("small", role?.description || "", "role-metadata");
      label.append(metadata);
      if (role) context.permissions(role.id).then(rows=>{
        if (view.active()) metadata.textContent=[role.description,rows.filter(p=>p.active).length + " permisos activos"].filter(Boolean).join(" · ");
      }).catch(()=>{});
    }
    let revision=0;
    async function updatePreview() {
      const current=++revision;
      grantsReady=false;
      submit.disabled=true;
      const ids=[...assignment.querySelectorAll("input:checked")].map(box=>box.value);
      previewBody.replaceChildren(skeleton());
      try {
        const results=await Promise.all(ids.map(id=>context.permissions(id)));
        if (!view.active() || revision!==current) return;
        const sources=Object.create(null);
        for (const [index,result] of results.entries()) {
          const role=catalog.find(role=>String(role.id)===ids[index]);
          for (const permission of result.filter(p=>p.active)) (sources[permission.code] ||= []).push(role.code);
        }
        currentPreview=Object.keys(sources);
        previewBody.replaceChildren(permissionsPanel(currentPreview,sources));
        grantsReady=true;
        submit.disabled=false;
      } catch (err) {
        if (!view.active() || revision!==current) return;
        previewBody.replaceChildren(empty("No pudimos consultar los permisos",errorText(err),button("Reintentar",()=>void updatePreview())));
      }
    }
    assignment.addEventListener("change",()=>void updatePreview());
    void updatePreview();
    let busy=false;
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if (busy || !wizard.last() || !form.reportValidity()) return;
      busy=true; submit.disabled=true; error.hidden=true; assignment.disabled = true; drawer.dataset.busy = "true";
      try {
        const body=readFields(form,operation).body;
        const choice=[...assignment.querySelectorAll("input:checked")].map(box=>box.value);
        if (choice.length > 100) throw new Error("Selecciona hasta 100 roles.");
        const desired=catalog.filter(role=>choice.includes(String(role.id)));
        const response=await api.request(operation.path,{method:"POST",body});
        if (!view.active()) return;
        const user=response.data;
        const assignmentNeeded=choice.length !== 1 || choice[0] !== String(defaultRole.id);
        form.reset();
        delete drawer.dataset.dirty;
        delete drawer.dataset.busy;
        await finishNewUser(user,body.password,desired,assignmentNeeded);
      } catch (err) {
        if (view.active()) fieldErrors(form,err,error);
      } finally { busy=false; submit.disabled=false; assignment.disabled = false; delete drawer.dataset.busy; }
    });
  } catch (error) {
    if (view.active()) view.content.replaceChildren(empty("No pudimos abrir el alta",errorText(error),button("Reintentar",()=>void newUser(key))));
  }
}

async function finishNewUser(user,password,roles,needsAssignment) {
  const view=drawerView("Cuenta creada",user.username,"modal-wide");
  drawerSecret=password;
  password=undefined;
  const summary=node("div",undefined,"form-stack");
  const outcome=node("div",undefined,"form-stack");
  const sensitive=node("div",undefined,"card");
  sensitive.append(node("h2","Contraseña temporal"),node("p","Se muestra en este resumen hasta que cierres el panel.","help"));
  const secret=node("code",drawerSecret,"secret-value");
  const copy=button("Copiar",async ()=>{
    try { await navigator.clipboard.writeText(drawerSecret); notify("Contraseña copiada."); }
    catch { notify("Selecciona el texto de la contraseña y cópialo manualmente.",true); }
  });
  sensitive.append(secret,copy);
  const actions=node("div",undefined,"actions");
  const again=button("Crear otro",()=>void newUser());
  const detail=button("Ir al detalle",()=>void openDetails("users",user),"primary");
  actions.append(again,detail);
  summary.append(detailList(user,["username","firstName","lastName","email","phone","status"]),outcome,sensitive,actions);
  view.content.append(summary);
  async function finalize(assign) {
    if (!view.active()) return;
    drawer.dataset.busy = "true";
    outcome.replaceChildren(skeleton());
    again.disabled=true;
    detail.disabled=true;
    if (assign) {
      try {
        await api.request("/api/v1/users/"+user.id+"/roles",{method:"PUT",body:{ids:roles.map(role=>numId(role.id))}});
      } catch (error) {
        if (view.active()) {
          const retry=button("Reintentar asignación",()=>void finalize(true),"primary");
          outcome.replaceChildren(node("p","La cuenta ya existe. Quedó pendiente reemplazar sus roles. "+errorText(error),"notice error"),retry);
          again.disabled=false;
          detail.disabled=false;
          delete drawer.dataset.busy;
        }
        return;
      }
    }
    try {
      const [assignments,grants]=await Promise.all([
        api.request("/api/v1/users/"+user.id+"/roles"),
        api.request("/api/v1/users/"+user.id+"/permissions")
      ]);
      if (!view.active()) return;
      outcome.replaceChildren(node("h3","Roles activos"),node("p",assignments.data.join(", ") || "Sin roles activos"),
        node("h3","Permisos efectivos"),permissionsPanel(grants.data));
    } catch (error) {
      if (view.active()) outcome.replaceChildren(node("p","El alta se completó. No pudimos consultar los roles y permisos de la cuenta. "+errorText(error),"notice warning"),
        button("Consultar de nuevo",()=>void finalize(false)));
    } finally {
      if (view.active()) { again.disabled=false; detail.disabled=false; delete drawer.dataset.busy; }
    }
    navigate("users",filters.get("users"));
    void render("users",{sync:false});
  }
  await finalize(needsAssignment);
}

function showSession(session) {
  restricted=Boolean(session.mustChangePassword);
  $("#login-view").hidden=true;
  $("#workspace").hidden=false;
  loginForm.reset();
  $("#login-toggle").textContent="Mostrar contraseña";
  $("#login-toggle").setAttribute("aria-pressed","false");
  loginForm.elements.password.type="password";
  void renderRoute({sync:false});
  if (restricted) actionForm("POST /api/v1/auth/change-password");
}

async function startSession(session) {
  if (!session.mustChangePassword) await loadAccount();
  showSession(session);
}

const loginButton = loginForm.querySelector('button[type="submit"]');
let loginBusy = true;
loginButton.disabled=true;
async function restoreLogin() {
  loginButton.textContent="Comprobando sesión…";
  try {
    const session=await api.restore();
    if (session) await startSession(session);
  } catch (error) { returnToLogin(errorText(error),true); }
  finally { loginBusy=false; loginButton.disabled=false; loginButton.textContent="Entrar"; }
}
loginForm.addEventListener("submit",async event=>{
  event.preventDefault();
  if (loginBusy) return;
  loginBusy=true;
  loginButton.disabled=true;
  loginButton.textContent="Entrando…";
  $("#login-error").hidden=true;
  const values=new FormData(loginForm);
  try {
    await startSession(await api.login({identifier:values.get("identifier").trim(),password:values.get("password")}));
  } catch(error) { returnToLogin(errorText(error),true); }
  finally { loginBusy=false;loginButton.disabled=false;loginButton.textContent="Entrar"; }
});
$("#login-toggle").addEventListener("click",event=>showPassword(loginForm.elements.password,event.currentTarget));
async function logout() {
  const trigger = $("#account-menu");
  trigger.disabled = true;
  try { await api.logout(); returnToLogin("Sesión cerrada."); }
  catch (error) { if (error.status === 401) returnToLogin("La sesión ya no está activa."); else notify(errorText(error),true); }
  finally { trigger.disabled = false; }
}
const mobileMenu = $("#menu-toggle");
function setMobileMenu(expanded, restoreFocus = false) {
  $("#workspace").classList.toggle("menu-open",expanded);
  mobileMenu.setAttribute("aria-expanded",String(expanded));
  if (expanded) $("#navigation button")?.focus();
  else if (restoreFocus) mobileMenu.focus();
}
mobileMenu.prepend(icon("menu",19));
mobileMenu.addEventListener("click", () => setMobileMenu(mobileMenu.getAttribute("aria-expanded") !== "true",true));
$("#sidebar-cover").addEventListener("click", () => setMobileMenu(false,true));
addEventListener("keydown", event => {
  if (event.key === "Escape" && mobileMenu.getAttribute("aria-expanded") === "true") setMobileMenu(false,true);
});
matchMedia("(max-width: 740px)").addEventListener("change", () => setMobileMenu(false));
$("#collapse-sidebar").prepend(icon("panel",18));
$("#search-toggle").prepend(icon("search",16));
$("#skip-content").addEventListener("click",()=>stage.focus());
const theme = $("#theme-toggle");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
function applyTheme(value) {
  const preference = ["light","dark","system"].includes(value) ? value : "system";
  theme.value = preference;
  document.documentElement.dataset.theme = preference === "system" ? (systemTheme.matches ? "dark" : "light") : preference;
  document.documentElement.dataset.themePreference = preference;
}
try { applyTheme(localStorage.getItem("access.theme")); } catch { applyTheme("system"); }
systemTheme.addEventListener("change",()=>{ if (theme.value === "system") applyTheme("system"); });
theme.addEventListener("change",()=>{
  applyTheme(theme.value);
  try { localStorage.setItem("access.theme",theme.value); } catch {}
});
const collapseSidebar = $("#collapse-sidebar");
function setSidebarCollapsed(collapsed) {
  $("#workspace").classList.toggle("sidebar-collapsed",collapsed);
  const label = collapsed ? "Expandir menú" : "Contraer menú";
  collapseSidebar.setAttribute("aria-label",label);
  collapseSidebar.title = label;
  collapseSidebar.querySelector("span").textContent = label;
}
try { setSidebarCollapsed(localStorage.getItem("access.sidebar") === "collapsed"); } catch {}
collapseSidebar.addEventListener("click", () => {
  const collapsed = !$("#workspace").classList.contains("sidebar-collapsed");
  setSidebarCollapsed(collapsed);
  try { localStorage.setItem("access.sidebar",collapsed ? "collapsed" : "expanded"); } catch {}
});
const passwordInput = loginForm.elements.password;
for (const event of ["keydown","keyup"]) passwordInput.addEventListener(event, e => {
  if (typeof e.getModifierState === "function") $("#caps-warning").hidden = !e.getModifierState("CapsLock");
});
passwordInput.addEventListener("blur",()=>{ $("#caps-warning").hidden=true; });
$("#account-menu").addEventListener("click", e => showMenu(e.currentTarget,[
  ["Mi cuenta",()=>go("account")],
  ["Mis sesiones",()=>go("sessions")],
  ["Cerrar sesión",() => void logout()]
]));
setupPalette($("#command-dialog"),$("#search-toggle"), term => {
  if (!account || restricted) return [];
  const features = Object.entries(modules)
    .filter(([key])=>["summary","account"].includes(key)||operationsFor(key).length)
    .map(([key,[label]])=>({label,icon:key,run:()=>go(key)}));
  if (can("POST /api/v1/auth/register")) features.push({label:"Nuevo usuario",icon:"users",run:()=>void newUser()});
  if (can("POST /api/v1/roles")) features.push({label:"Nuevo rol",icon:"roles",run:()=>actionForm("POST /api/v1/roles")});
  if (term) for (const key of ["users","roles","permissions"]) {
    if (can(lists[key].key)) features.push({label:"Buscar «"+term+"» en "+modules[key][0].toLowerCase(),search:true,run:()=>go(key,{search:term})});
  }
  return features;
});
void restoreLogin();
