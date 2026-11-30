import { node, button } from "./components.js";
import { captions, statuses, passwordNames } from "../core/presentation.js";

export function control(field, namespace, selectedId, operation) {
  const label = node("label", captions[field.name] || field.name);
  if (["sort", "description", "ids"].includes(field.name)) label.className = "wide";
  let input;
  const options = operation.key === "PATCH /api/v1/users/{id}/status" && field.name === "status"
    ? ["ACTIVE", "INACTIVE", "SUSPENDED"]
    : field.type === "boolean" ? ["true", "false"] : field.enum;
  if (options) {
    input = node("select");
    input.add(new Option("Selecciona una opción", ""));
    for (const value of options) input.add(new Option(statuses[value] || ({true:"Sí",false:"No"})[value] || value, value));
  } else {
    input = node("input");
    input.type = passwordNames.has(field.name) ? "password"
      : field.format === "email" ? "email" : field.format === "date-time" ? "datetime-local"
      : field.type === "integer" && namespace === "query" && field.format !== "int64" ? "number" : "text";
    if (input.type === "number") {
      input.step = "1";
      if (Number.isFinite(field.minimum)) input.min = field.minimum;
      if (Number.isFinite(field.maximum)) input.max = field.maximum;
    }
    if (field.type === "integer" && input.type === "text") input.inputMode = "numeric";
    if (field.maxLength) input.maxLength = field.maxLength;
    if (field.minLength) input.minLength = field.minLength;
    if (field.example) input.placeholder = field.example;
    if (field.name === "ids") input.placeholder = "Ej. 1, 4, 8";
    if (field.name === "password" && operation.method === "POST" && operation.key !== "POST /api/v1/auth/change-password") {
      label.firstChild.textContent = "Contraseña temporal";
    }
    if (input.type === "password") input.autocomplete = field.name === "currentPassword" ? "current-password" : "new-password";
    if (field.name === "id" && namespace === "path" && selectedId) input.value = selectedId;
  }
  if (field.default !== undefined && namespace === "query") input.value = field.default;
  input.required = field.name !== "ids" && !!field.required;
  input.name = namespace + ":" + field.name;
  label.append(input);
  if (field.name === "ids") label.append(node("span", "Escribe IDs separados por comas. El campo vacío retira todas las asignaciones.", "field-hint"));
  if (field.name === "password") label.append(node("span", "Mínimo 15 caracteres y hasta 72 bytes UTF-8.", "field-hint"));
  if (field.name === "sort" && field.hint) label.append(node("span", field.hint.replace("Sort as field,asc or field,desc. Fields:", "Formato campo,asc o campo,desc. Campos:"), "field-hint"));
  return label;
}

export function readFields(form, operation) {
  const query = new URLSearchParams();
  let path = operation.path;
  const body = {};
  for (const field of [...operation.params, ...operation.body]) {
    const namespace = field.location || "body";
    const input = form.elements.namedItem(namespace + ":" + field.name);
    const raw = passwordNames.has(field.name) ? input.value : input.value.trim();
    if (field.type === "array") {
      const ids = raw ? raw.split(",").map(value => value.trim()) : [];
      if (ids.length > (field.maxItems || 100) || ids.some(id => !positiveId(id))) {
        throw new Error("Usa identificadores enteros positivos separados por comas (máximo 100).");
      }
      body[field.name] = [...new Set(ids)].map(id => Number.isSafeInteger(Number(id)) ? Number(id) : id);
      continue;
    }
    if (!raw && !field.required) continue;
    if (field.pattern && !new RegExp("^(?:" + field.pattern + ")$").test(raw)) {
      throw new Error((captions[field.name] || field.name) + " tiene un formato inválido.");
    }
    if (field.type === "integer" && (namespace === "path" || field.format === "int64") && !positiveId(raw)) {
      throw new Error((captions[field.name] || field.name) + " debe ser un entero positivo.");
    }
    if (namespace === "path") path = path.replace("{" + field.name + "}", encodeURIComponent(raw));
    if (namespace === "query") query.set(field.name, field.format === "date-time" ? new Date(raw).toISOString() : raw);
    if (namespace === "body") body[field.name] = field.type === "boolean" ? raw === "true" : raw;
  }
  if (body.password !== undefined) {
    if (body.password !== body.confirmation) throw new Error("Las contraseñas deben coincidir.");
    if ([...body.password].length < 15 || new TextEncoder().encode(body.password).length > 72) {
      throw new Error("La contraseña debe tener al menos 15 caracteres y ocupar hasta 72 bytes UTF-8.");
    }
  }
  return { path: path + (query.size ? "?" + query : ""), body: operation.body.length ? body : undefined };
}

export function positiveId(value) {
  return /^[1-9][0-9]{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}

export function showPassword(input, trigger) {
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  trigger.textContent = show ? "Ocultar" : "Mostrar";
  trigger.setAttribute("aria-pressed",String(show));
}

export function formFields(operation, ids={}, current={}, fields=operation.body) {
  const form = node("form",undefined,"form-stack");
  form.method = "post";
  const grid = node("div",undefined,"form-grid");
  const used = [...operation.params,...fields];
  for (const field of used) {
    const namespace = field.location || "body";
    const label = control(field,namespace,ids.id,operation);
    const input = label.querySelector("input,select");
    if (namespace === "path" && ids[field.name] !== undefined) {
      input.value = ids[field.name];
      input.readOnly = true;
      label.hidden = true;
    }
    if (namespace === "body" && !passwordNames.has(field.name) && current[field.name] !== undefined) {
      input.value = Array.isArray(current[field.name]) ? current[field.name].join(", ") : current[field.name] ?? "";
    }
    const fieldError = node("span",undefined,"field-error");
    fieldError.hidden = true;
    fieldError.id = "error-" + namespace + "-" + field.name;
    label.append(fieldError);
    input.setAttribute("aria-describedby",fieldError.id);
    input.addEventListener("input",() => { fieldError.hidden = true; input.removeAttribute("aria-invalid"); });
    if (field.pattern) {
      const rule = new RegExp("^(?:" + field.pattern + ")$");
      input.addEventListener("input", () => input.setCustomValidity(input.value && !rule.test(input.value.trim())
        ? "Revisa el formato de este campo." : ""));
    }
    if (passwordNames.has(field.name)) {
      const wrap = node("span",undefined,"password-wrap");
      const toggle = button("Mostrar", () => showPassword(input,toggle),"ghost");
      toggle.setAttribute("aria-label","Mostrar u ocultar " + (captions[field.name] || field.name).toLowerCase());
      toggle.setAttribute("aria-pressed","false");
      input.replaceWith(wrap);
      wrap.append(input,toggle);
    }
    grid.append(label);
  }
  const error = node("div",undefined,"notice error");
  error.setAttribute("role","alert");
  error.hidden = true;
  form.append(grid,error);
  const password = form.elements.namedItem("body:password");
  const confirmation = form.elements.namedItem("body:confirmation");
  if (password && confirmation) {
    const meter = node("div",undefined,"password-meter");
    const bar = node("span");
    meter.append(bar);
    meter.setAttribute("aria-hidden","true");
    const help = node("p","Mínimo 15 caracteres, hasta 72 bytes UTF-8.","help");
    help.id = "password-check";
    help.setAttribute("aria-live","polite");
    password.setAttribute("aria-describedby",password.getAttribute("aria-describedby")+" "+help.id);
    form.append(meter,help);
    const validate = () => {
      const value = password.value;
      const lengthOK = [...value].length >= 15;
      const bytesOK = new TextEncoder().encode(value).length <= 72;
      const variety = [/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].filter(test => test.test(value)).length;
      const score = value ? Math.min(5,variety + Number(value.length >= 20)) : 0;
      bar.style.width = score*20+"%";
      help.textContent = !value ? "Mínimo 15 caracteres, hasta 72 bytes UTF-8."
        : !lengthOK ? "Agrega más caracteres para llegar a 15."
        : !bytesOK ? "La contraseña supera los 72 bytes."
        : confirmation.value !== value ? "La longitud es válida. Revisa la confirmación."
        : "Las contraseñas coinciden. Fortaleza " + (score >= 4 ? "alta." : score >= 3 ? "media." : "baja.");
      password.setCustomValidity(value && (!lengthOK || !bytesOK) ? help.textContent : "");
      confirmation.setCustomValidity(confirmation.value && confirmation.value !== value ? "Las contraseñas deben coincidir." : "");
    };
    password.addEventListener("input",validate);
    confirmation.addEventListener("input",validate);
  }
  return {form,error};
}

export function fieldErrors(form,error,panel) {
  panel.hidden = false;
  panel.textContent = error.message || "No se pudo completar la acción.";
  for (const [key,value] of Object.entries(error.fields || {})) {
    const input = form.elements.namedItem("body:" + key) || form.elements.namedItem("query:" + key);
    const field = input?.closest("label")?.querySelector(".field-error");
    const text = String(value);
    const message = ({
      "must not be blank":"Completa este campo.",
      "must not be null":"Completa este campo.",
      "must be a well-formed email address":"Escribe un correo válido."
    })[text] || "Revisa el formato o la longitud de este campo.";
    if (field) {
      field.textContent = message;
      field.hidden = false;
      input.setAttribute("aria-invalid","true");
    }
  }
  const invalid = form.querySelector('[aria-invalid="true"]');
  if (invalid) invalid.focus();
}

