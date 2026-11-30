const shapes = {
  summary:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  account:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z",
  users:"M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M21 21v-2a4 4 0 0 0-3-4 M17 3a4 4 0 0 1 0 8",
  roles:"M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6z M9 12l2 2 4-4",
  permissions:"M3 21l6-6 M8 16l3 3 M15 15a6 6 0 1 0-6-6 6 6 0 0 0 6 6z",
  sessions:"M3 4h18v13H3z M9 21h6 M12 17v4",
  audit:"M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  search:"M21 21l-4.4-4.4 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z",
  panel:"M3 4h18v16H3z M9 4v16",
  close:"M6 6l12 12 M18 6 6 18",
  empty:"M3 7h18v13H3z M3 7l3-4h12l3 4 M3 12h5l2 3h4l2-3h5",
  arrow:"M5 12h13 M13 6l6 6-6 6",
  previous:"m15 6-6 6 6 6",
  next:"m9 6 6 6-6 6",
  plus:"M12 5v14 M5 12h14",
  download:"M12 3v12 M7 10l5 5 5-5 M5 17v4h14v-4",
  menu:"M4 6h16 M4 12h16 M4 18h16",
  more:"M5 12h.01 M12 12h.01 M19 12h.01",
  filter:"M4 7h16 M7 12h10 M10 17h4",
  refresh:"M20 11a8 8 0 1 0-2 6 M20 4v7h-7",
  alert:"M12 3 2 21h20z M12 9v4 M12 17h.01"
};

export function icon(name, size = 20) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.65");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", shapes[name] || shapes.empty);
  svg.append(path);
  return svg;
}
