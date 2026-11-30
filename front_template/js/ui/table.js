import { captions } from "../core/presentation.js";
import { icon } from "./icon.js";
import { node, button, initials } from "./components.js";

export function createTableKit({ display, sessionId, timeFormatter }) {
  let openMenu;
  function table(target, rows, columns, {open, actions} = {}) {
    const shell = node("div",undefined,"table-scroll");
    const el = node("table",undefined,"data-table");
    el.setAttribute("role","table");
    const head = el.createTHead().insertRow();
    const body = el.createTBody();
    const hasActions = actions && rows.some(row => actions(row).length);
    const columnGroup = node("colgroup");
    columns.forEach((key,index) => {
      const col = node("col");
      if (key === "status" || key === "active") col.style.width = "8.5rem";
      else if (/At$/.test(key)) col.style.width = "9rem";
      else if (index === 0) col.style.width = "23%";
      columnGroup.append(col);
    });
    if (hasActions) {
      const col = node("col");
      col.style.width = "6.75rem";
      columnGroup.append(col);
    }
    el.prepend(columnGroup);
    for (const key of columns) {
      const cell = node("th", captions[key] || key);
      cell.scope = "col";
      head.append(cell);
    }
    if (hasActions) head.append(node("th","Acciones"));
    for (const row of rows) {
      const tr = body.insertRow();
      if (open) {
        tr.className = "clickable";
        tr.addEventListener("click", event => {
          if (!event.target.closest("button,a,input,select,summary")) open(row);
        });
      }
      columns.forEach((key,index) => {
        const cell = tr.insertCell();
        cell.dataset.label = captions[key] || key;
        cell.dataset.column = key;
        const value = row[key];
        if (index === 0 && open) {
          const name = button(key === "username" ? [row.firstName,row.lastName].filter(Boolean).join(" ") || value : display(key,value), () => open(row), "ghost");
          name.className = "name-link";
          if (key === "username") {
            const identity = node("div",undefined,"table-ident");
            const info = node("div");
            info.append(name,node("small",String(value || "")));
            identity.append(node("span",initials(row),"avatar"),info);
            cell.append(identity);
          } else cell.append(name);
        } else if (key === "status" || key === "result" || key === "active") {
          const style = [true,"ACTIVE","SUCCESS"].includes(value) ? "success"
            : ["LOCKED","SUSPENDED","DELETED","FAILURE"].includes(value) ? "danger" : "warning";
          cell.append(node("span",key === "active" ? (value ? "Activo" : "Inactivo") : display(key,value),"badge "+style));
        } else if (/At$/.test(key) && value) {
          cell.className = "nowrap";
          const time = node("time",relative(value));
          time.dateTime = value;
          time.title = timeFormatter.format(new Date(value));
          cell.append(time);
        } else if (key === "userAgent") {
          const device = node("span", shortAgent(value));
          device.title = value || "";
          cell.append(icon("sessions",16),document.createTextNode(" "),device);
          if (String(row.id) === sessionId()) cell.append(document.createTextNode(" "),node("span","Esta sesión","badge success"));
        } else cell.textContent = display(key,value);
      });
      if (hasActions) {
        const cell = tr.insertCell();
        cell.dataset.label = "Acciones";
        cell.className = "row-controls";
        const options = actions(row);
        if (options.length === 1 && options[0][0] === "Revocar") {
          const revoke = button("Revocar",options[0][1],"danger");
          revoke.classList.add("nowrap");
          cell.append(revoke);
        } else if (options.length) {
          const handle = button("", () => showMenu(handle,options));
          handle.append(icon("more",18));
          handle.classList.add("menu-button");
          handle.setAttribute("aria-label","Acciones de " + (row.username || row.name || row.code || row.id));
          handle.setAttribute("aria-expanded","false");
          cell.append(handle);
        }
      }
    }
    shell.append(el);
    target.append(shell);
  }

  function relative(value) {
    const delta = (new Date(value).getTime() - Date.now()) / 1000;
    for (const [unit, size] of [["day",86400],["hour",3600],["minute",60]]) {
      if (Math.abs(delta) >= size) return new Intl.RelativeTimeFormat("es-CO",{numeric:"auto",style:"short"}).format(Math.round(delta/size),unit);
    }
    return Math.abs(delta) < 10 ? "Ahora" : new Intl.RelativeTimeFormat("es-CO",{numeric:"auto",style:"short"}).format(Math.round(delta),"second");
  }

  function shortAgent(raw) {
    if (!raw) return "Dispositivo desconocido";
    const expression = [["Edg/","Edge"],["Chrome/","Chrome"],["Firefox/","Firefox"],["Version/","Safari"]].find(([part]) => raw.includes(part));
    const browser = expression ? expression[1] + " " + (raw.split(expression[0])[1].match(/^\d+/)?.[0] || "") : "Navegador";
    const system = ["Android","iPhone","iPad","Windows","Mac","Linux"].find(value => raw.includes(value));
    return browser.trim() + (system ? " · " + system : "");
  }

  function closeMenu(focus = false) {
    if (!openMenu) return;
    const {panel, anchor} = openMenu;
    panel.remove();
    anchor.setAttribute("aria-expanded","false");
    openMenu = undefined;
    if (focus) anchor.focus();
  }

  function showMenu(anchor,options) {
    if (openMenu?.anchor === anchor) { closeMenu(true); return; }
    closeMenu();
    const panel = node("div", undefined, "menu-panel");
    panel.setAttribute("role","group");
    panel.setAttribute("aria-label","Acciones");
    for (const [label,handler] of options) panel.append(button(label, () => { closeMenu(true); handler(); }, "ghost"));
    document.body.append(panel);
    const bounds = anchor.getBoundingClientRect();
    panel.style.left = Math.max(8,Math.min(bounds.right - panel.offsetWidth,innerWidth - panel.offsetWidth - 8))+"px";
    panel.style.top = Math.max(8,Math.min(bounds.bottom + 5,innerHeight - panel.offsetHeight - 8))+"px";
    anchor.setAttribute("aria-expanded","true");
    openMenu = {panel,anchor};
    panel.firstElementChild.focus();
  }
  document.addEventListener("click",event => {
    if (openMenu && !openMenu.panel.contains(event.target) && !openMenu.anchor.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown",event => { if (event.key === "Escape" && openMenu) closeMenu(true); });
  addEventListener("resize", () => closeMenu());
  addEventListener("scroll", () => closeMenu(), true);

  return { table, showMenu, closeMenu };
}
