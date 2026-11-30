import { icon } from "./icon.js";

export function setupPalette(dialog, trigger, getCommands) {
  const input = dialog.querySelector("input");
  const list = dialog.querySelector("[role=listbox]");
  let selection = 0;
  let matches = [];
  const draw = () => {
    const query = input.value.trim();
    const needle = query.toLocaleLowerCase("es");
    matches = getCommands(query).filter(command => command.search
      || command.label.toLocaleLowerCase("es").includes(needle));
    selection = Math.max(0, Math.min(selection, matches.length - 1));
    list.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "help";
      empty.textContent = "No hay acciones autorizadas que coincidan.";
      list.append(empty);
      input.removeAttribute("aria-activedescendant");
    }
    for (const [index, command] of matches.entries()) {
      const item = document.createElement("button");
      item.type = "button";
      item.id = "command-" + index;
      item.className = "command-item";
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(selection === index));
      item.tabIndex = -1;
      item.append(icon(command.icon || "search", 17), document.createTextNode(command.label));
      item.addEventListener("click", () => run(index));
      list.append(item);
    }
    if (matches.length) input.setAttribute("aria-activedescendant", "command-" + selection);
  };
  const run = index => {
    const action = matches[index];
    if (!action) return;
    dialog.close();
    action.run();
  };
  const open = () => {
    if (trigger.hidden || trigger.closest("[hidden]") || document.querySelector("dialog[open]")) return;
    input.value = "";
    selection = 0;
    draw();
    dialog.showModal();
    input.focus();
  };
  input.addEventListener("input", () => { selection = 0; draw(); });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      run(selection);
    } else if (["ArrowDown", "ArrowUp"].includes(event.key) && matches.length) {
      event.preventDefault();
      selection = (selection + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      draw();
      list.children[selection]?.scrollIntoView({block:"nearest"});
    }
  });
  trigger.addEventListener("click", open);
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k"
        && !trigger.hidden && !trigger.closest("[hidden]") && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      open();
    }
  });
}
