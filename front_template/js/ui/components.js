import { icon } from "./icon.js";

export function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

export function button(text, handler, kind = "secondary") {
  const element = node("button", text, "button " + kind);
  element.type = "button";
  element.addEventListener("click", handler);
  return element;
}

export function initials(user) {
  return [user?.firstName, user?.lastName].map(value => value?.[0] || "").join("").toUpperCase() || "U";
}

export function pageHeader(title, text, action) {
  const head = node("header", undefined, "heading");
  const group = node("div");
  group.append(node("h1", title), node("p", text));
  head.append(group);
  if (action) head.append(action);
  return head;
}

export function section(title) {
  const card = node("section", undefined, "card");
  card.append(node("h2", title));
  return card;
}

export function skeleton() {
  const el = node("div", undefined, "skeleton");
  el.setAttribute("role","status");
  el.setAttribute("aria-label","Cargando");
  for (let index = 0; index < 5; index++) el.append(node("span"));
  return el;
}

export function empty(title, message, action) {
  const el = node("div", undefined, "empty");
  const marker = icon("empty",28);
  marker.classList.add("empty-icon");
  el.append(marker, node("strong", title), node("p", message));
  if (action) el.append(action);
  return el;
}

