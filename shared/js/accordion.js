// One chevron button per rank group: the panel is the button's next sibling,
// and max-height drives the open/close transition in every app's CSS.
export const accordionEffect = (element) => {
  if (!element) {
    return;
  }

  const panel = element.nextElementSibling;
  if (!panel) {
    return;
  }

  const expanded = !panel.style.maxHeight;
  element.classList.toggle("active", expanded);
  element.setAttribute("aria-expanded", String(expanded));
  panel.style.maxHeight = expanded ? `${panel.scrollHeight}px` : null;
};
