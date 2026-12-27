// @license MIT Copyright (c) 2026 Life OS contributors. Upstream player notices retained.
import { ExercisePlayer } from "./index";
type Demo = {
  id: string;
  sourceName: string;
  muscles: { name: string; share: number }[];
  primary: number[];
  secondary: number[];
};
const muscleIds: Record<string, number> = {
  Chest: 1,
  "Front Delts": 2,
  "Side Delts": 2,
  "Rear Delts": 2,
  Biceps: 3,
  Triceps: 4,
  Forearms: 5,
  Core: 6,
  Obliques: 7,
  Traps: 8,
  Lats: 9,
  Glutes: 11,
  Quads: 12,
  Adductors: 13,
  Hamstrings: 14,
  Calves: 15,
  Tibialis: 16,
  Neck: 17,
  "Upper Back": 18,
  "Hip Flexors": 19,
};
export async function mountExerciseDemo(container: HTMLElement, demo: Demo) {
  let disposed = false,
    player: ExercisePlayer | null = null;
  const dialog = container.closest("dialog"),
    canvas = document.createElement("canvas");
  canvas.tabIndex = 0;
  canvas.role = "button";
  const label = () => {
    canvas.ariaLabel =
      (player?.playing ? "Pause" : "Play") +
      " illustrative exercise animation. Drag horizontally to rotate; pinch or use + and - to zoom. Arrow keys adjust the view.";
    canvas.ariaPressed = String(player?.playing ?? false);
  };
  label();
  container.replaceChildren(canvas);
  container.dataset.status = "loading";
  container.ariaBusy = "true";
  const clean = () => {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    visibility.disconnect();
    document.removeEventListener("visibilitychange", hide);
    player?.dispose();
    player = null;
    container.dataset.status = "disposed";
  };
  const observer = new MutationObserver(() => {
    if (!container.isConnected || (dialog && !dialog.open)) clean();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  const suspend = () => {
    player?.suspend();
    if (container.dataset.status !== "loading")
      container.dataset.status = "paused";
    label();
  };
  const hide = () => {
    if (document.hidden) suspend();
  };
  document.addEventListener("visibilitychange", hide);
  const visibility = new IntersectionObserver((entries) => {
    if (!entries[0]?.isIntersecting) suspend();
  });
  visibility.observe(canvas);
  const toggle = () => {
    if (!player) return;
    if (player.playing) player.pause();
    else player.play();
    container.dataset.status = player.playing ? "playing" : "paused";
    label();
  };
  try {
    player = new ExercisePlayer(canvas, {
      data: "/demos/talktofit-af19398",
      accent: "#5c7db8",
      background: "#f1f0f5",
      onFrame: (frame) => {
        container.dataset.frame = String(frame);
      },
    });
    const weights = demo.muscles.map((m) =>
      demo.primary.includes(muscleIds[m.name]!)
        ? 1
        : demo.secondary.includes(muscleIds[m.name]!)
          ? 0.45
          : 0,
    );
    if (!(await player.load(demo.id, "male", weights)) || disposed) {
      clean();
      return clean;
    }
    player.setInteractive(true);
    canvas.style.touchAction = "pan-y";
    container.dataset.status = "ready";
    container.ariaBusy = "false";
    container.dataset.renderer = "webgl";
    if (
      !document.hidden &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      player.play();
    else player.pause();
    label();
    let down = { x: 0, y: 0 };
    canvas.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) toggle();
    });
    canvas.addEventListener("keydown", (e) => {
      if (!player) return;
      const key = e.key;
      if (
        [
          " ",
          "Enter",
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
          "Home",
          "r",
          "R",
        ].includes(key)
      )
        e.preventDefault();
      if (key === " " || key === "Enter") toggle();
      if (key === "ArrowLeft") player.rotate(-0.35);
      if (key === "ArrowRight") player.rotate(0.35);
      if (["+", "=", "ArrowUp"].includes(key)) player.zoom(0.8);
      if (["-", "ArrowDown"].includes(key)) player.zoom(1.25);
      if (key === "Home") player.resetView();
      if (key === "r" || key === "R") player.seek(0);
    });
  } catch {
    clean();
    container.dataset.status = "unavailable";
    container.ariaBusy = "false";
    const error = document.createElement("p");
    error.role = "status";
    error.textContent =
      "3D reference unavailable. Reconnect to load this exercise. Instructions and workout logging remain available.";
    container.replaceChildren(error);
  }
  return clean;
}
