import {node,button,empty,skeleton} from "./components.js";

export function tabs(target, entries, initial, errorText) {
  const nav = node("div",undefined,"tabs");
  nav.setAttribute("role","tablist");
  nav.setAttribute("aria-label","Detalle");
  const panel = node("div",undefined,"form-stack");
  panel.id="detail-tab-content";
  panel.setAttribute("role","tabpanel");
  target.append(nav,panel);
  const buttons = [];
  let revision = 0;
  function activate(index, focus = false) {
    const selection = entries[index];
    if (!selection) return;
    buttons.forEach((item, position) => {
      item.setAttribute("aria-selected",String(position === index));
      item.tabIndex = position === index ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby",buttons[index].id);
    panel.replaceChildren(skeleton());
    const token = ++revision;
    const live = () => token === revision && panel.isConnected;
    Promise.resolve().then(() => selection[1](panel,live)).catch(error => {
      if (live()) panel.replaceChildren(empty("No pudimos cargar esta sección",errorText(error),button("Reintentar",() => activate(index))));
    });
    if (focus) buttons[index].focus();
  }
  entries.forEach(([label],index) => {
    const action = button(label, () => activate(index), "ghost");
    action.id = "detail-tab-"+index;
    action.setAttribute("role","tab");
    action.setAttribute("aria-controls",panel.id);
    action.addEventListener("keydown",event => {
      const step = ({ArrowRight:1,ArrowLeft:-1})[event.key];
      const next = step ? (index + step + entries.length) % entries.length
        : event.key === "Home" ? 0 : event.key === "End" ? entries.length-1 : null;
      if (next !== null) { event.preventDefault(); activate(next,true); }
    });
    nav.append(action);
    buttons.push(action);
  });
  activate(Math.max(0,entries.findIndex(([label]) => label === initial)));
}

