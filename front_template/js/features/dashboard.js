import { icon } from "../ui/icon.js";

const metrics = [
  { label:"Usuarios", path:"/api/v1/users", view:"users" },
  { label:"Roles", path:"/api/v1/roles", view:"roles" },
  { label:"Permisos", path:"/api/v1/permissions", view:"permissions" },
  { label:"Mis sesiones", path:"/api/v1/auth/sessions", view:"sessions" }
];
const number = new Intl.NumberFormat("es-CO");

export function dashboard(target, { api, can, go, openEvent, refresh, signal, ui }) {
  const {node, button, pageHeader, empty, skeleton, display} = ui;
  const reload = button("Actualizar",refresh);
  reload.prepend(icon("refresh",16));
  target.append(pageHeader("Resumen", "Consulta el estado del acceso y la actividad reciente.", reload));

  const grid = node("div", undefined, "metric-grid");
  const columns = node("div", undefined, "dashboard-columns");
  target.append(grid,columns);
  const apiPage = (path, query = "") => api.request(path + "?page=0&size=1" + query,{signal});
  const total = result => result.pagination?.totalElements ?? result.data.length;
  const counts = new Map();
  for (const {label, path, view} of metrics) {
    if (!can("GET " + path)) continue;
    const item = button("", () => go(view, {}), "metric");
    const tile = node("span",undefined,"dashboard-icon " + view);
    const arrow = icon("arrow",17);
    arrow.classList.add("metric-arrow");
    tile.append(icon(view,19));
    const value = node("strong",undefined,"metric-number pending");
    value.setAttribute("aria-live", "polite");
    value.setAttribute("aria-label","Cargando total");
    item.append(tile, arrow, node("span",label,"metric-label"), value);
    grid.append(item);
    const request = apiPage(path).then(total);
    counts.set(view,request);
    request.then(count => {
      if (signal.aborted) return;
      value.classList.remove("pending");
      value.removeAttribute("aria-label");
      value.textContent = number.format(count);
    }, () => {
      if (signal.aborted) return;
      value.classList.remove("pending");
      value.textContent = "—";
      value.setAttribute("aria-label","Total no disponible");
    });
  }

  if (can("GET /api/v1/audit")) {
    const recent = node("section",undefined,"surface dashboard-panel");
    const header = node("header",undefined,"dashboard-panel-header");
    header.append(node("h2","Actividad reciente"),button("Ver auditoría",() => go("audit",{}),"ghost"));
    const content = node("div",undefined,"dashboard-panel-body");
    recent.append(header,content);
    columns.append(recent);
    content.append(skeleton());
    api.request("/api/v1/audit?page=0&size=6&sort=createdAt,desc",{signal}).then(({data}) => {
      if (signal.aborted) return;
      if (!data.length) {
        content.replaceChildren(empty("Aún no hay eventos", "Aquí aparecerá la actividad registrada."));
        return;
      }
      const timeline = node("ol",undefined,"timeline");
      for (const event of data) {
        const entry = node("li");
        const mark = node("span",undefined,"event-mark");
        mark.append(icon(event.result === "FAILURE" ? "alert" : "audit",16));
        mark.classList.toggle("failed",event.result === "FAILURE");
        const text = node("span",undefined,"event-copy");
        const action = display("action",event.action);
        const resource = display("resourceType",event.resourceType);
        const description = event.result === "FAILURE" ? resource + " · " + display("result",event.result) : resource;
        text.append(node("strong",action),node("small",description));
        const date = node("time",display("createdAt",event.createdAt),"event-time");
        if (event.createdAt) date.dateTime = event.createdAt;
        const link = button("",() => openEvent(event),"event-link");
        link.append(mark,text,date);
        entry.append(link);
        timeline.append(entry);
      }
      content.replaceChildren(timeline);
    }).catch(() => {
      if (!signal.aborted) content.replaceChildren(empty("Actividad no disponible","Actualiza el resumen para reintentar."));
    });
  }

  if (counts.has("users")) {
    const health = node("section",undefined,"surface dashboard-panel");
    const header = node("header",undefined,"dashboard-panel-header");
    header.append(node("h2","Estado de usuarios"));
    const body = node("div",undefined,"dashboard-panel-body account-health");
    body.append(skeleton());
    health.append(header,body);
    columns.append(health);
    const path = "/api/v1/users";
    Promise.all([counts.get("users"),apiPage(path,"&status=ACTIVE").then(total),apiPage(path,"&status=LOCKED").then(total)])
      .then(([population, active, blocked]) => {
        if (signal.aborted) return;
        const categories = [
          ["Activos", active, "positive", "ACTIVE"],
          ["Bloqueados", blocked, "negative", "LOCKED"],
          ["Otros estados", Math.max(0,population - active - blocked), "neutral", ""]
        ];
        const bar = node("div",undefined,"status-bar");
        bar.setAttribute("aria-hidden","true");
        const list = node("ul",undefined,"health-legend");
        for (const [label, count, style, status] of categories) {
          if (count > 0) {
            const segment = node("span",undefined,style);
            segment.style.flexGrow = count;
            bar.append(segment);
          }
          const dot = node("span",undefined,"status-dot " + style);
          const entry = node("li");
          const row = status ? button("",() => go("users",{status}),"health-link") : node("div",undefined,"health-row");
          row.append(dot,node("span",label),node("strong",number.format(count)));
          entry.append(row);
          list.append(entry);
        }
        body.replaceChildren(bar,list);
      }).catch(() => {
        if (!signal.aborted) body.replaceChildren(empty("Estados no disponibles","Actualiza el resumen para reintentar."));
      });
  }

  if (!columns.children.length) {
    const profile = node("section",undefined,"surface dashboard-panel");
    const header = node("header",undefined,"dashboard-panel-header");
    header.append(node("h2","Tu cuenta"),button("Ver perfil",() => go("account"),"ghost"));
    profile.append(header,node("p","Consulta tus roles, permisos y opciones de seguridad.","profile-shortcut"));
    columns.append(profile);
  }
}
