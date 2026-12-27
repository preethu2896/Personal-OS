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
    interactive = false,
    player: ExercisePlayer | null = null,
    playButton: HTMLButtonElement | null = null;
  const dialog = container.closest("dialog");
  const canvas = document.createElement("canvas");
  canvas.setAttribute(
    "aria-label",
    "Interactive 3D exercise reference. Playback and rotation controls follow.",
  );
  const controls = document.createElement("div");
  controls.className = "exercise-demo-controls";
  const status = document.createElement("p");
  status.className = "sub";
  status.role = "status";
  status.textContent = "Loading the selected reference…";
  const label = document.createElement("p");
  label.className = "sub";
  label.textContent =
    "Illustrative coded motion · Not medically validated · Muscle emphasis is approximate.";
  container.replaceChildren(canvas, status, controls, label);
  container.dataset.status = "loading";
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
  const pauseFor = (reason: string) => {
    player?.suspend();
    if (playButton) playButton.textContent = "Play";
    if (container.dataset.status !== "loading")
      container.dataset.status = "paused";
    status.textContent = reason;
  };
  const hide = () => {
    if (document.hidden) pauseFor("Paused while the app is hidden.");
  };
  document.addEventListener("visibilitychange", hide);
  const visibility = new IntersectionObserver((entries) => {
    if (!entries[0]?.isIntersecting) pauseFor("Paused while out of view.");
  });
  visibility.observe(canvas);
  const button = (text: string, action: () => void, label = text) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    if (label !== text) b.ariaLabel = label;
    b.onclick = action;
    controls.append(b);
    return b;
  };
  try {
    player = new ExercisePlayer(canvas, {
      data: "/demos/talktofit-af19398",
      accent: "#5c7db8",
      background: "#f1f0f5",
      onFrame: (frame) => {
        container.dataset.frame = String(frame);
      },
      onMuscle: (id) => {
        status.textContent = id
          ? demo.muscles[id - 1]?.name + " · Approximate demonstration region"
          : "All demonstration muscle groups";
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
    player.pause();
    container.dataset.status = "ready";
    container.dataset.renderer = "webgl";
    status.textContent = demo.sourceName + " · Paused. Tap Play to animate.";
    const play = (playButton = button("Play", () => {
      if (!player) return;
      if (player.playing) {
        player.pause();
        play.textContent = "Play";
        container.dataset.status = "paused";
      } else {
        player.play();
        play.textContent = "Pause";
        container.dataset.status = "playing";
      }
    }));
    button("Restart", () => player?.seek(0));
    button("↶", () => player?.rotate(-0.35), "Rotate reference left");
    button("↷", () => player?.rotate(0.35), "Rotate reference right");
    button("+", () => player?.zoom(0.8), "Zoom reference in");
    button("−", () => player?.zoom(1.25), "Zoom reference out");
    button("Reset view", () => player?.resetView());
    const rotation = button("Enable rotation", () => {
      interactive = !interactive;
      player?.setInteractive(interactive);
      rotation.textContent = interactive ? "Done rotating" : "Enable rotation";
      rotation.ariaPressed = String(interactive);
      status.textContent = interactive
        ? "Drag the model to rotate. Choose Done rotating to scroll normally."
        : "Page scrolling enabled. Use the arrow and zoom buttons, or Enable rotation.";
    });
    const speedLabel = document.createElement("label");
    speedLabel.textContent = "Playback speed";
    const speed = document.createElement("select");
    speed.ariaLabel = "Playback speed";
    for (const x of [0.25, 0.5, 1, 1.5]) {
      const o = document.createElement("option");
      o.value = String(x);
      o.textContent = x + "×";
      o.selected = x === 1;
      speed.append(o);
    }
    speed.onchange = () => {
      if (player) player.speed = +speed.value;
    };
    speedLabel.append(speed);
    controls.append(speedLabel);
    const muscleLabel = document.createElement("label");
    muscleLabel.textContent = "Muscle emphasis";
    const muscle = document.createElement("select");
    muscle.ariaLabel = "Demonstration muscle emphasis";
    for (const [value, text] of [
      ["all", "Primary + secondary"],
      ["primary", "Primary"],
      ["secondary", "Secondary"],
      ["neutral", "Neutral"],
    ]) {
      const o = document.createElement("option");
      o.value = value!;
      o.textContent = text!;
      muscle.append(o);
    }
    muscle.onchange = () =>
      player?.highlight(
        demo.muscles.map((m, i) =>
          muscle.value === "neutral"
            ? 0
            : muscle.value === "all"
              ? weights[i]!
              : muscle.value === "primary"
                ? demo.primary.includes(muscleIds[m.name]!)
                  ? 1
                  : 0
                : demo.secondary.includes(muscleIds[m.name]!)
                  ? 0.7
                  : 0,
        ),
      );
    muscleLabel.append(muscle);
    controls.append(muscleLabel);
    const credit = document.createElement("p");
    credit.className = "sub";
    const a = document.createElement("a");
    a.href = "/demos/talktofit-af19398/LICENSES.txt";
    a.textContent =
      "Exercise reference © 2026 Mustafa Cihat Aykaş · MIT. Equipment: gym3d · MIT. Three.js · MIT.";
    a.target = "_blank";
    a.rel = "noopener";
    credit.append(a);
    container.append(credit);
  } catch (error) {
    clean();
    container.dataset.status = "unavailable";
    container.replaceChildren(status, label);
    status.textContent =
      "3D reference unavailable. If offline, reconnect once to load this exercise. Instructions and workout logging remain available.";
  }
  return clean;
}
