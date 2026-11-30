export function mountWizard(form, steps, { onReview, canAdvance = () => true }) {
  let index = 0;
  const stepper = document.createElement("ol");
  stepper.className = "stepper";
  stepper.setAttribute("aria-label", "Progreso del formulario");
  const markers = steps.map(({ label }, position) => {
    const marker = document.createElement("li");
    marker.textContent = (position + 1) + ". " + label;
    stepper.append(marker);
    return marker;
  });
  const actions = document.createElement("div");
  actions.className = "wizard-actions";
  const back = document.createElement("button");
  back.type = "button";
  back.className = "button secondary";
  back.textContent = "Atrás";
  const next = document.createElement("button");
  next.type = "button";
  next.className = "button primary";
  next.textContent = "Continuar";
  const submit = form.querySelector("button[type=submit]");
  const controls = steps.map(({ panel }) => Array.from(
    panel.querySelectorAll("input,select,textarea"),
    field => ({ field, disabled: field.disabled })
  ));
  actions.append(back, next, submit);
  form.prepend(stepper);
  for (const step of steps) form.append(step.panel);
  form.append(actions);

  function show(position, focus = true) {
    index = position;
    steps.forEach(({ panel }, offset) => {
      panel.hidden = offset !== index;
      for (const { field, disabled } of controls[offset]) {
        field.disabled = disabled || panel.hidden;
      }
      if (offset === index) markers[offset].setAttribute("aria-current", "step");
      else markers[offset].removeAttribute("aria-current");
    });
    back.hidden = index === 0;
    submit.hidden = index !== steps.length - 1;
    next.hidden = !submit.hidden;
    if (!submit.hidden) onReview?.();
    if (focus) {
      const title = steps[index].panel.querySelector("h3");
      if (title) { title.tabIndex = -1; title.focus(); }
    }
  }
  function advance() {
    for (const input of steps[index].panel.querySelectorAll("input,select,textarea")) {
      if (!input.reportValidity()) return;
    }
    if (canAdvance(index)) show(index + 1);
  }
  form.addEventListener("submit", event => {
    if (index === steps.length - 1) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  }, true);
  back.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", advance);
  show(0, false);
  return { last: () => index === steps.length - 1 };
}
