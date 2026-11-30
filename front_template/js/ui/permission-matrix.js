export function permissionMatrix(catalog, selected, disabled, { node, labels }) {
  const root = node("div", undefined, "permissions-list matrix");
  const search = node("input");
  search.type = "search";
  search.placeholder = "Buscar por nombre o código";
  const label = node("label", "Buscar permisos");
  label.append(search);
  const summary = node("p", "", "help");
  summary.setAttribute("aria-live", "polite");
  root.append(label, summary);
  const groups = new Map();
  const controls = [];
  for (const permission of [...catalog].sort((a,b) => a.code.localeCompare(b.code))) {
    const prefix = permission.code.split("_")[0];
    if (!groups.has(prefix)) {
      const details = node("details");
      details.open = true;
      const count = node("summary", labels[prefix] || prefix);
      const fieldset = node("fieldset", undefined, "choice-group");
      fieldset.setAttribute("aria-label", labels[prefix] || prefix);
      const toggle = node("input");
      toggle.type = "checkbox";
      const all = node("label");
      all.append(toggle, node("span", "Seleccionar grupo"));
      fieldset.append(node("p", "Permisos para " + (labels[prefix] || prefix).toLowerCase() + ".", "help"), all);
      details.append(count, fieldset);
      root.append(details);
      const group = { details, count, fieldset, toggle, rows: [], label: labels[prefix] || prefix };
      groups.set(prefix, group);
      toggle.addEventListener("change", () => {
        for (const row of group.rows) if (!row.box.disabled && !row.label.hidden) row.box.checked = toggle.checked;
        update();
      });
    }
    const group = groups.get(prefix);
    const box = node("input");
    box.type = "checkbox";
    box.value = String(permission.id);
    box.checked = selected.has(box.value);
    box.disabled = disabled.has(box.value);
    box.addEventListener("change", update);
    const item = node("label");
    item.append(box, node("span", ((permission.name && permission.name !== permission.code) ? permission.name + " · " : "") + permission.code + (permission.active ? "" : " · Inactivo")));
    group.fieldset.append(item);
    group.rows.push({ box, label:item, permission });
    controls.push(box);
  }
  function update() {
    const needle = search.value.trim().toLowerCase();
    for (const group of groups.values()) {
      const visible = group.rows.filter(row => {
        row.label.hidden = !((row.permission.name || "") + " " + row.permission.code).toLowerCase().includes(needle);
        return !row.label.hidden;
      });
      group.details.hidden = visible.length === 0;
      if (needle && visible.length) group.details.open = true;
      const mutable = visible.filter(row => !row.box.disabled);
      const checked = mutable.filter(row => row.box.checked).length;
      group.toggle.disabled = !mutable.length;
      group.toggle.checked = mutable.length > 0 && checked === mutable.length;
      group.toggle.indeterminate = checked > 0 && checked < mutable.length;
      group.count.textContent = group.label + " · " + group.rows.filter(row => row.box.checked).length + " de " + group.rows.length;
    }
    const total = controls.filter(box => box.checked).length;
    const added = controls.filter(box => box.checked && !selected.has(box.value)).length;
    const removed = controls.filter(box => !box.checked && selected.has(box.value)).length;
    summary.textContent = total + " seleccionados · " + added + " nuevos · " + removed + " retirados";
  }
  search.addEventListener("input", update);
  update();
  return { root, ids: () => controls.filter(box => box.checked).map(box => box.value) };
}
