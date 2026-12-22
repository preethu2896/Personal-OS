// One native top-layer dialog, including flows which replace its contents.
window.installSheets = function installSheets(dialog) {
  const root = document.documentElement;
  const viewport = window.visualViewport;
  let active,
    drag,
    backdrop,
    unwinding = false;
  const marker = "lifeSheet";
  const ownsEntry = () => history.state?.[marker] === true;
  const markOpen = () =>
    history.pushState({ ...history.state, [marker]: true }, "");
  function forgetEntry() {
    if (!ownsEntry()) return;
    const state = { ...history.state };
    delete state[marker];
    history.replaceState(state, "");
  }
  // Reload and forward navigation never resurrect an editor or its draft.
  forgetEntry();
  function fit() {
    if (!active) return;
    const height = viewport?.height ?? window.innerHeight;
    dialog.style.setProperty("--visible-height", height + "px");
    dialog.style.setProperty(
      "--visible-top",
      (viewport?.offsetTop ?? 0) + "px",
    );
  }
  viewport?.addEventListener("resize", fit);
  viewport?.addEventListener("scroll", fit);
  window.addEventListener("resize", fit);

  function open() {
    if (!active) {
      active = {
        x: scrollX,
        y: scrollY,
        origin: document.activeElement,
        restoration: history.scrollRestoration,
      };
      history.scrollRestoration = "manual";
      if (!unwinding) markOpen();
      root.classList.add("sheet-open");
    }
    dialog.classList.add("life-sheet");
    dialog.setAttribute("aria-labelledby", "dialogName");
    const close = dialog.querySelector('[aria-label="Close"]');
    close.type = "button";
    close.classList.add("sheet-close");
    const grip = document.createElement("button");
    grip.type = "button";
    grip.className = "sheet-grip";
    grip.setAttribute("aria-label", "Dismiss sheet");
    dialog.prepend(grip);
    drag = backdrop = null;
    fit();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const input = dialog.querySelector("input:not([type=checkbox]),textarea");
    // Don't summon the phone keyboard until the user chooses a field.
    ((matchMedia("(pointer:fine)").matches && input) || close).focus({
      preventScroll: true,
    });
  }
  function dismiss(navigating = false) {
    if (!active) return;
    const { x, y, origin, restoration } = active;
    active = drag = backdrop = null;
    dialog.close();
    dialog.replaceChildren();
    root.classList.remove("sheet-open");
    if (origin?.isConnected) origin.focus({ preventScroll: true });
    window.scrollTo({ left: x, top: y, behavior: "instant" });
    history.scrollRestoration = restoration;
    if (!navigating && ownsEntry()) {
      unwinding = true;
      history.back();
    }
  }
  window.addEventListener("popstate", () => {
    if (unwinding) {
      unwinding = false;
      // A fast reopen can precede the previous entry's asynchronous pop.
      if (active) markOpen();
      return;
    }
    dismiss(true);
    forgetEntry();
  });
  window.addEventListener("pagehide", () => dismiss(true));
  window.addEventListener("pageshow", () => {
    if (!active) forgetEntry();
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) dismiss();
  });

  function outside(e) {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX >= r.right ||
      e.clientY < r.top ||
      e.clientY >= r.bottom
    );
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!active) return;
      if (!e.isPrimary || e.button !== 0) return;
      backdrop = outside(e);
      if (e.target.closest(".sheet-grip")) {
        e.target.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, y: e.clientY };
      }
    },
    true,
  );
  dialog.addEventListener("pointercancel", () => {
    drag = backdrop = null;
  });
  dialog.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const distance = e.clientY - drag.y;
    drag = null;
    if (distance >= 32) {
      // Suppress the release click if the browser synthesizes one after a swipe.
      const shield = new AbortController();
      const options = { capture: true, once: true, signal: shield.signal };
      window.addEventListener(
        "click",
        (event) => {
          if (event.detail) {
            event.preventDefault();
            event.stopImmediatePropagation();
          }
          shield.abort();
        },
        options,
      );
      window.addEventListener("pointerdown", () => shield.abort(), options);
      setTimeout(() => shield.abort(), 500);
      dismiss();
    }
  });
  document.addEventListener(
    "click",
    (e) => {
      if (!active) return;
      const close = e.target.closest(".sheet-close,.sheet-grip");
      const overlay = backdrop && outside(e);
      backdrop = false;
      if (!close && !overlay) return;
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    },
    true,
  );
  return { open, dismiss };
};
