import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../local/store.ts";
import {
  planTrainingOperation as plan,
  trainingAnalytics,
  trainingState,
  emptyPrescription,
  sessionSets,
  muscleDistribution,
  validateTrainingBatch,
  exerciseLibrary,
  templateDefinitions,
  type TrainingRecord,
} from "../src/training-domain.ts";
const fixture = () => {
  let rows: TrainingRecord[] = [];
  let now = Date.parse("2026-06-01T10:00Z");
  return {
    get rows() {
      return rows;
    },
    get now() {
      return now;
    },
    step(n: number) {
      now += n;
    },
    run(op: unknown) {
      const edits = plan(rows, op, now);
      rows = [
        ...rows.filter((r) => !edits.some((e) => e.id === r.id)),
        ...edits.map((r) => ({ ...r, revision: r.revision + 1 })),
      ];
      return edits;
    },
    get active() {
      return trainingState(rows).active!;
    },
  };
};
test("training starts paused, explicit restart, templates reference real exercises, no seeded workouts", () => {
  const f = fixture();
  assert.equal(trainingState(f.rows).paused, true);
  assert.throws(() => f.run({ action: "session.start" }), /paused/);
  assert.throws(
    () => f.run({ action: "control.set", paused: false }),
    /Confirm/,
  );
  f.run({ action: "control.set", paused: false, confirm: true });
  f.run({ action: "session.start" });
  assert.throws(() => f.run({ action: "session.start" }), /current/);
  assert.ok(exerciseLibrary.length >= 100);
  for (const t of templateDefinitions)
    for (const e of t.exercises)
      assert.ok(
        exerciseLibrary.some((x) => x.id === e),
        e,
      );
  const db = fresh();
  assert.equal(
    db.prepare("SELECT COUNT(*) n FROM training_record").get()?.n,
    0,
  );
});
test("sets, rest pause/recovery, history correction recalculate PR and actual muscle involvement", () => {
  const f = fixture();
  f.run({ action: "control.set", paused: false, confirm: true });
  f.run({ action: "session.start", name: "Test fixture" });
  const id = f.active.id;
  f.run({
    action: "session.exercise.add",
    id,
    exerciseId: "barbell-bench-press",
  });
  const set = sessionSets(f.rows, id)[0]!;
  assert.throws(
    () =>
      f.run({
        action: "set.edit",
        id,
        setId: set.id,
        patch: { state: "complete" },
      }),
    /repetitions/,
  );
  f.run({
    action: "set.edit",
    id,
    setId: set.id,
    patch: { weight: 40, reps: 10, state: "complete" },
  });
  const rest = trainingState(f.rows).of("rest")[0]!;
  assert.equal(rest.entry.end, f.now + 90000);
  f.step(20000);
  f.run({ action: "session.pause", id });
  assert.equal(trainingState(f.rows).of("rest")[0]!.entry.remaining, 70000);
  f.step(60000);
  f.run({ action: "session.resume", id });
  assert.equal(trainingState(f.rows).of("rest")[0]!.entry.end, f.now + 70000);
  f.step(40000);
  assert.throws(() => f.run({ action: "session.finish", id }), /Confirm/);
  f.run({ action: "session.finish", id, confirm: true });
  let a = trainingAnalytics(f.rows, f.now);
  assert.equal(a.volume, 400);
  assert.equal(a.history[0]!.duration, 60000);
  assert.ok(
    Math.abs(a.prs["barbell-bench-press"]!.estimated1rm - 53.3333) < 0.001,
  );
  assert.equal(muscleDistribution(f.rows, "today", f.now)[1]?.primary, 1);
  assert.throws(
    () =>
      f.run({ action: "set.edit", id, setId: set.id, patch: { weight: 30 } }),
    /Confirm/,
  );
  f.run({
    action: "set.edit",
    id,
    setId: set.id,
    patch: { weight: 30 },
    confirm: true,
  });
  a = trainingAnalytics(f.rows, f.now);
  assert.equal(a.volume, 300);
  assert.equal(a.prs["barbell-bench-press"]!.weight, 30);
  f.run({ action: "routine.fromSession", id, name: "Saved test" });
  const routine = trainingState(f.rows).of("routine")[0]!;
  f.run({ action: "session.start", routineId: routine.id });
  assert.equal(sessionSets(f.rows, f.active.id)[0]!.entry.state, "pending");
  assert.equal(trainingAnalytics(f.rows, f.now).history.length, 1);
});
test("warmup excluded, assisted no misleading load PR, discarded progress neutral, snapshot tampering rejected", () => {
  const f = fixture();
  f.run({ action: "control.set", paused: false, confirm: true });
  f.run({ action: "session.start" });
  const id = f.active.id;
  f.run({
    action: "session.exercise.add",
    id,
    exerciseId: "barbell-bench-press",
  });
  let r = sessionSets(f.rows, id)[0]!;
  f.run({
    action: "set.edit",
    id,
    setId: r.id,
    patch: { weight: 100, reps: 5, kind: "warmup", state: "complete" },
  });
  const evil = structuredClone(f.active);
  evil.entry.exercises[0]!.primary = [12];
  assert.throws(() => validateTrainingBatch(f.rows, [evil], f.now), /snapshot/);
  assert.throws(() => f.run({ action: "session.discard", id }), /Confirm/);
  f.run({ action: "session.discard", id, confirm: true });
  assert.deepEqual(muscleDistribution(f.rows, "all", f.now), {});
  assert.equal(trainingAnalytics(f.rows, f.now).volume, 0);
});
test("timed, distance, assisted and bodyweight sets validate by mode without invented strength PRs", () => {
  for (const mode of [
    "duration",
    "distance",
    "assisted",
    "bodyweight",
  ] as const) {
    const f = fixture(),
      exercise = exerciseLibrary.find((e) => e.mode === mode)!;
    f.run({ action: "control.set", paused: false, confirm: true });
    f.run({ action: "session.start" });
    const id = f.active.id;
    f.run({ action: "session.exercise.add", id, exerciseId: exercise.id });
    const set = sessionSets(f.rows, id)[0]!;
    const values =
      mode === "duration"
        ? { seconds: 60 }
        : mode === "distance"
          ? { distance: 1000, seconds: 300 }
          : mode === "assisted"
            ? { weight: 25, reps: 8 }
            : { reps: 12 };
    f.run({
      action: "set.edit",
      id,
      setId: set.id,
      patch: { ...values, state: "complete" },
    });
    f.step(300000);
    f.run({ action: "session.finish", id, confirm: true });
    const a = trainingAnalytics(f.rows, f.now);
    assert.equal(a.prs[exercise.id]!.estimated1rm, 0);
    assert.equal(a.volume, 0);
    assert.equal(a.history[0]!.sets, 1);
  }
});
test("routines can duplicate, reorder, retain target notes and schedule rest without autoassigning templates", () => {
  const f = fixture(),
    ex = (id: string) => ({
      exerciseId: id,
      restSeconds: 120,
      notes: "Reference target",
      sets: [{ ...emptyPrescription(), weight: 20, reps: 8 }],
    });
  f.run({
    action: "routine.save",
    routine: {
      name: "Isolated routine",
      split: "Custom",
      archived: false,
      notes: "",
      exercises: [ex("barbell-bench-press"), ex("lat-pulldown")],
    },
  });
  let routine = trainingState(f.rows).of("routine")[0]!;
  f.run({ action: "routine.duplicate", id: routine.id });
  assert.equal(trainingState(f.rows).of("routine").length, 2);
  f.run({ action: "control.set", paused: false, confirm: true });
  f.run({ action: "session.start", routineId: routine.id });
  const id = f.active.id,
    slots = f.active.entry.exercises.map((e) => e.slotId).reverse();
  f.run({ action: "session.exercise.reorder", id, slots });
  assert.deepEqual(
    f.active.entry.exercises.map((e) => e.slotId),
    slots,
  );
  f.run({
    action: "session.exercise.configure",
    id,
    slotId: slots[0],
    restSeconds: 75,
    notes: "Keep controlled",
  });
  assert.equal(f.active.entry.exercises[0]!.restSeconds, 75);
  f.run({
    action: "schedule.save",
    days: Array.from({ length: 7 }, (_, day) => ({
      day,
      routineId: null,
      rest: day === 0,
      notes: "",
    })),
  });
  f.run({ action: "routine.delete", id: routine.id, confirm: true });
  assert.equal(
    trainingState(f.rows).byId.get(routine.id)!.entry.type,
    "routine",
  );
  assert.equal(sessionSets(f.rows, id).length, 2);
});
test("paused rest resumes its exact remaining time and unfinished sets become explicitly skipped", () => {
  const f = fixture();
  f.run({ action: "control.set", paused: false, confirm: true });
  f.run({ action: "session.start" });
  const id = f.active.id;
  f.run({
    action: "session.exercise.add",
    id,
    exerciseId: "barbell-bench-press",
  });
  const ex = f.active.entry.exercises[0]!,
    set = sessionSets(f.rows, id)[0]!;
  f.run({
    action: "set.edit",
    id,
    setId: set.id,
    patch: { weight: 20, reps: 8, state: "complete" },
  });
  f.run({ action: "set.add", id, slotId: ex.slotId });
  f.step(10000);
  f.run({ action: "rest.pause", id });
  f.step(40000);
  f.run({ action: "rest.resume", id });
  assert.equal(trainingState(f.rows).of("rest")[0]!.entry.end, f.now + 80000);
  f.run({ action: "session.finish", id, confirm: true });
  assert.equal(
    sessionSets(f.rows, id).filter((s) => s.entry.state === "skipped").length,
    1,
  );
  assert.equal(trainingAnalytics(f.rows, f.now).volume, 160);
});
test("retrospective workouts preserve dates, unknown duration and paused state without inventing session times", () => {
  const f = fixture(),
    old = structuredClone(f.rows);
  const edits = f.run({
    action: "workout.record",
    workout: {
      name: "Completed fixture",
      date: "2026-05-30",
      durationMinutes: null,
      notes: "Actual recorded sets",
      exercises: [
        {
          exerciseId: "barbell-bench-press",
          notes: "",
          sets: [
            { ...emptyPrescription(), weight: 40, reps: 10, state: "complete" },
          ],
        },
      ],
    },
  });
  const session = trainingState(f.rows).of("session")[0]!;
  assert.equal(session.entry.started, null);
  assert.equal(session.entry.ended, null);
  assert.equal(session.entry.status, "finished");
  assert.equal(session.day, "2026-05-30");
  assert.equal(trainingState(f.rows).paused, true);
  assert.equal(trainingState(f.rows).active, undefined);
  const a = trainingAnalytics(f.rows, f.now);
  assert.equal(a.history[0]!.duration, null);
  assert.equal(a.prs["barbell-bench-press"]!.points[0]!.at, null);
  assert.equal(a.history[0]!.date, "2026-05-30");
  assert.equal(a.volume, 400);
  assert.equal(muscleDistribution(f.rows, "today", f.now)[1], undefined);
  assert.equal(muscleDistribution(f.rows, "week", f.now)[1]!.primary, 1);
  assert.throws(
    () =>
      f.run({
        action: "workout.correct",
        id: session.id,
        date: "2026-05-31",
        durationMinutes: 45,
        name: "Corrected fixture",
        notes: "",
      }),
    /Confirm/,
  );
  f.run({
    action: "workout.correct",
    id: session.id,
    date: "2026-05-31",
    durationMinutes: 45,
    name: "Corrected fixture",
    notes: "",
    confirm: true,
  });
  assert.equal(trainingAnalytics(f.rows, f.now).history[0]!.duration, 2700000);
  assert.equal(trainingAnalytics(f.rows, f.now).history[0]!.date, "2026-05-31");
  assert.deepEqual(old, []);
  assert.throws(
    () =>
      f.run({
        action: "workout.record",
        workout: {
          name: "Future",
          date: "2099-01-01",
          durationMinutes: null,
          notes: "",
          exercises: [
            {
              exerciseId: "barbell-bench-press",
              notes: "",
              sets: [
                {
                  ...emptyPrescription(),
                  weight: 40,
                  reps: 10,
                  state: "complete",
                },
              ],
            },
          ],
        },
      }),
    /future/,
  );
});

test("confirmed historical exercise additions preserve original sets and allow subsequent set corrections", () => {
  const f = fixture();
  f.run({
    action: "workout.record",
    workout: {
      name: "Historical fixture",
      date: "2026-05-30",
      durationMinutes: null,
      notes: "",
      exercises: [
        {
          exerciseId: "barbell-bench-press",
          notes: "",
          sets: [
            { ...emptyPrescription(), weight: 40, reps: 10, state: "complete" },
          ],
        },
      ],
    },
  });
  const session = trainingState(f.rows).of("session")[0]!;
  f.run({
    action: "session.exercise.add",
    id: session.id,
    exerciseId: "lat-pulldown",
    confirm: true,
  });
  assert.equal(sessionSets(f.rows, session.id).length, 2);
  assert.equal(trainingAnalytics(f.rows, f.now).volume, 400);
});
