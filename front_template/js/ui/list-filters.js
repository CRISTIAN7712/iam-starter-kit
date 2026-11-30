import { captions, statuses } from "../core/presentation.js";
import { node, button } from "./components.js";
import { control } from "./forms.js";
import { icon } from "./icon.js";

const sortNames = { id: "Identificador", username: "Usuario", name: "Nombre", code: "Código", createdAt: "Creación", action: "Acción" };
const searchHints = { users: "Nombre, usuario o correo", roles: "Nombre o código del rol", permissions: "Nombre o código del permiso" };

export function listFilters(view, operation, initial, onChange, onError) {
  const form = node("form", undefined, "list-filters");
  const bar = node("div", undefined, "filter-bar");
  const panel = node("div", undefined, "advanced-filters");
  panel.id = "advanced-filters";
  panel.hidden = true;
  const fields = operation.params.filter(field => field.location === "query" && field.name !== "page");
  const controls = new Map();
  let applied = initial;
  let timer;

  for (const field of fields) {
    const name = field.name;
    const label = control(field, "query", undefined, operation);
    let input = label.querySelector("input,select");
    if (name === "sort") {
      input = node("select");
      input.add(new Option("Predeterminado", ""));
      for (const key of (field.hint.split("Fields: ")[1] || "").match(/\w+/g) || []) {
        for (const [direction, text] of [["asc","↑"],["desc","↓"]]) {
          const name = sortNames[key] || captions[key] || key;
          const option = new Option(name + " " + text, key + "," + direction);
          option.setAttribute("aria-label",name + (direction === "asc" ? " ascendente" : " descendente"));
          input.add(option);
        }
      }
      if (initial.sort && !Array.from(input.options).some(option => option.value === initial.sort)) {
        input.add(new Option(initial.sort, initial.sort));
      }
      label.replaceChildren(node("span","Orden"), input);
      label.className = "filter-sort";
      bar.append(label);
    } else if (name === "search") {
      input.type = "search";
      input.placeholder = searchHints[view] || "Buscar";
      label.className = "filter-search";
      label.replaceChildren(node("span", "Buscar en el listado", "sr-only"), icon("search", 17), input);
      bar.prepend(label);
    } else {
      if (input.tagName === "SELECT") input.options[0].textContent = "Todos";
      if (field.default !== undefined) input.placeholder = String(field.default);
      panel.append(label);
    }
    controls.set(name, {input, field});
    setValue(input, initial[name]);
  }

  const toggle = button("", () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) panel.querySelector("input,select")?.focus();
  }, "secondary filter-toggle");
  const tally = node("span", "", "filter-tally");
  toggle.append(icon("filter",17), node("span", fields.some(field => !["search","size","sort"].includes(field.name)) ? "Filtros" : "Vista"), tally);
  toggle.setAttribute("aria-controls",panel.id);
  toggle.setAttribute("aria-expanded","false");
  bar.append(toggle);
  if (!controls.has("search") && !controls.has("sort")) bar.classList.add("compact");

  const chips = node("div", undefined, "filter-chips");
  chips.setAttribute("aria-label","Filtros aplicados");
  const footer = node("div", undefined, "filter-footer");
  const submit = node("button","Aplicar filtros","button primary");
  submit.type = "submit";
  footer.append(button("Cancelar",close,"ghost"), submit);
  panel.append(footer);
  form.append(bar,chips,panel);

  function close() {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded","false");
    toggle.focus();
  }

  function setValue(input, value) {
    if (input.type === "datetime-local" && value) {
      const date = new Date(value);
      if (Number.isFinite(date.getTime())) {
        input.value = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16);
        return;
      }
    }
    input.value = value ?? "";
  }

  function selected(names) {
    const values = {};
    for (const name of names) {
      const {input, field} = controls.get(name);
      if (input.value.trim()) values[name] = field.format === "date-time" ? new Date(input.value).toISOString() : input.value.trim();
      else values[name] = undefined;
    }
    return values;
  }

  function updateChips() {
    const entries = Object.entries(applied).filter(([key,value]) =>
      controls.has(key) && !["search","sort","size"].includes(key) && value);
    chips.hidden = !entries.length;
    tally.hidden = !entries.length;
    tally.textContent = entries.length;
    chips.replaceChildren();
    for (const [key,value] of entries) {
      const {input} = controls.get(key);
      const label = captions[key] || key;
      const display = statuses[value] || (input.type === "datetime-local" ? input.value.replace("T"," ") : value);
      const remove = button(label + " · " + display, () => {
        setValue(input);
        commit({[key]:undefined});
        toggle.focus();
      }, "filter-chip");
      remove.append(icon("close",14));
      remove.setAttribute("aria-label", "Quitar filtro " + label + " " + display);
      chips.append(remove);
    }
    if (entries.length > 1) chips.append(button("Quitar todos", () => {
      const cleared = {};
      for (const [key] of entries) {
        setValue(controls.get(key).input);
        cleared[key] = undefined;
      }
      commit(cleared);
      toggle.focus();
    }, "ghost"));
  }

  function commit(changes) {
    if (!form.isConnected) return;
    const next = {...applied, ...changes};
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    if (new URLSearchParams({...applied,page:0}).toString() === new URLSearchParams({...next,page:0}).toString()) return;
    applied = {...next, page:0};
    updateChips();
    onChange(applied);
  }

  const search = controls.get("search")?.input;
  search?.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => commit(selected(["search"])), 300);
  });
  controls.get("sort")?.input.addEventListener("change", () => commit(selected(["sort"])));
  form.addEventListener("submit", event => {
    event.preventDefault();
    clearTimeout(timer);
    try {
      if (panel.hidden) {
        if (search) commit(selected(["search"]));
        return;
      }
      commit(selected(controls.keys()));
      close();
    } catch { onError("Revisa el formato de los filtros."); }
  });
  footer.firstElementChild.addEventListener("click", () => {
    for (const [name,{input}] of controls) if (panel.contains(input)) setValue(input,applied[name]);
  });
  updateChips();
  return form;
}
