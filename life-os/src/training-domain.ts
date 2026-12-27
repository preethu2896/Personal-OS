import { z } from "zod";
import {
  exerciseLibrary,
  templateDefinitions,
  type Exercise,
} from "./exercise-library.ts";
export {
  exerciseLibrary,
  templateDefinitions,
  muscleNames,
  exerciseGroups,
  equipmentOptions,
} from "./exercise-library.ts";
const uuid = z.uuid(),
  text = z.string().max(2000),
  name = z.string().trim().min(1).max(120),
  ms = z.int().nonnegative().max(8640000000000000),
  num = z.number().min(0).max(10000).nullable();
const mode = z.enum([
  "weight",
  "bodyweight",
  "assisted",
  "duration",
  "distance",
]);
const groups = z
  .array(z.int().min(1).max(19))
  .max(19)
  .refine((x) => new Set(x).size === x.length);
const prescription = z.strictObject({
  kind: z.enum(["warmup", "working", "drop", "failure"]),
  weight: z.number().min(0).max(1500).nullable(),
  reps: z.int().min(0).max(10000).nullable(),
  seconds: num,
  distance: num,
  rpe: z.number().min(1).max(10).nullable(),
  rir: z.number().min(0).max(20).nullable(),
});
const target = z.strictObject({
  exerciseId: z.string().min(1).max(150),
  restSeconds: z.int().min(0).max(3600),
  notes: text,
  sets: z.array(prescription).min(1).max(30),
});
const routine = z
  .strictObject({
    name,
    split: z.enum([
      "Push",
      "Pull",
      "Legs",
      "Upper",
      "Lower",
      "Full body",
      "Custom",
    ]),
    notes: text,
    exercises: z.array(target).max(30),
    archived: z.boolean(),
  })
  .refine((x) => x.exercises.reduce((s, e) => s + e.sets.length, 0) <= 200);
const definition = z.strictObject({
  name,
  equipment: z.string().trim().min(1).max(80),
  mode,
  primary: groups,
  secondary: groups,
  instructions: z.string().trim().min(1).max(4000),
  pattern: z.string().max(80),
  archived: z.boolean(),
});
const snap = z.strictObject({
  slotId: uuid,
  exerciseId: z.string().min(1).max(150),
  name,
  mode,
  primary: groups,
  secondary: groups,
  restSeconds: z.int().min(0).max(3600),
  notes: text,
});
const weekday = z
  .strictObject({
    day: z.int().min(0).max(6),
    routineId: uuid.nullable(),
    rest: z.boolean(),
    notes: text,
  })
  .refine((x) => !x.rest || !x.routineId);
const entry = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("control"),
    paused: z.boolean(),
    active: uuid.nullable(),
  }),
  z.strictObject({ type: z.literal("exercise"), ...definition.shape }),
  z
    .object({ type: z.literal("routine"), ...routine.shape })
    .strict()
    .refine((x) => x.exercises.reduce((s, e) => s + e.sets.length, 0) <= 200),
  z
    .strictObject({
      type: z.literal("schedule"),
      days: z.array(weekday).length(7),
    })
    .refine((x) => new Set(x.days.map((d) => d.day)).size === 7),
  z
    .strictObject({
      type: z.literal("plan"),
      date: z.iso.date(),
      routineId: uuid.nullable(),
      rest: z.boolean(),
      notes: text,
    })
    .refine((x) => !x.rest || !x.routineId),
  z
    .strictObject({
      type: z.literal("session"),
      name,
      mode: z.literal("retrospective").optional(),
      workoutDate: z.iso.date().optional(),
      durationMinutes: z.number().positive().max(1440).nullable().optional(),
      started: ms.nullable(),
      ended: ms.nullable(),
      status: z.enum(["active", "paused", "finished", "discarded"]),
      pausedAt: ms.nullable(),
      pausedMs: ms,
      notes: text,
      exercises: z.array(snap).max(30),
    })
    .refine(
      (x) =>
        new Set(x.exercises.map((e) => e.slotId)).size === x.exercises.length &&
        (x.mode === "retrospective"
          ? x.status === "finished" &&
            !!x.workoutDate &&
            x.started === null &&
            x.ended === null &&
            x.pausedAt === null &&
            x.pausedMs === 0
          : x.started !== null &&
            (!x.ended || x.ended >= x.started) &&
            (x.status === "finished" || x.status === "discarded") ===
              !!x.ended &&
            (x.status === "paused"
              ? x.pausedAt !== null
              : x.pausedAt === null)),
    ),
  z
    .strictObject({
      type: z.literal("set"),
      sessionId: uuid,
      slotId: uuid,
      ordinal: z.int().min(0).max(100000),
      ...prescription.shape,
      state: z.enum(["pending", "complete", "skipped"]),
      completedAt: ms.nullable(),
      deleted: z.boolean(),
    })
    .refine((x) => (x.state === "complete") === (x.completedAt !== null)),
  z
    .strictObject({
      type: z.literal("rest"),
      sessionId: uuid,
      end: ms.nullable(),
      remaining: ms,
    })
    .refine((x) => !(x.end && x.remaining)),
]);
export const trainingRecord = z
  .strictObject({
    kind: z.literal("training"),
    id: z.string().max(100),
    day: z.iso.date(),
    created: ms,
    revision: z.int().min(0),
    confirmed: z.literal(true).optional(),
    entry,
  })
  .refine((x) =>
    x.entry.type === "control"
      ? x.id === "training-control"
      : x.entry.type === "schedule"
        ? x.id === "training-schedule"
        : x.entry.type === "plan"
          ? x.id === "training-plan-" + x.entry.date
          : x.entry.type === "rest"
            ? x.id === "rest-" + x.entry.sessionId
            : uuid.safeParse(x.id).success,
  );
export type TrainingRecord = z.infer<typeof trainingRecord>;
export type Entry = TrainingRecord["entry"];
const confirm = { confirm: z.literal(true).optional() },
  sid = { id: uuid };
const completedExercise = z.strictObject({
  exerciseId: z.string().min(1).max(150),
  notes: text,
  sets: z
    .array(
      z.strictObject({
        ...prescription.shape,
        state: z.enum(["complete", "skipped"]),
      }),
    )
    .min(1)
    .max(30),
});
export const completedWorkout = z
  .strictObject({
    name,
    date: z.iso.date(),
    durationMinutes: z.number().positive().max(1440).nullable(),
    notes: text,
    exercises: z.array(completedExercise).min(1).max(30),
  })
  .refine((x) => x.exercises.reduce((n, e) => n + e.sets.length, 0) <= 200);
export const trainingOperation = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("workout.record"),
    id: uuid.optional(),
    workout: completedWorkout,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("workout.correct"),
    ...sid,
    date: z.iso.date(),
    durationMinutes: z.number().positive().max(1440).nullable(),
    name,
    notes: text,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("control.set"),
    paused: z.boolean(),
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("exercise.save"),
    id: uuid.optional(),
    exercise: definition,
    ...confirm,
  }),
  z.strictObject({ action: z.literal("exercise.delete"), ...sid, ...confirm }),
  z.strictObject({
    action: z.literal("routine.save"),
    id: uuid.optional(),
    routine,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("routine.duplicate"),
    ...sid,
    name: name.optional(),
  }),
  z.strictObject({ action: z.literal("routine.delete"), ...sid, ...confirm }),
  z.strictObject({ action: z.literal("routine.fromSession"), ...sid, name }),
  z.strictObject({
    action: z.literal("schedule.save"),
    days: z.array(weekday).length(7),
  }),
  z.strictObject({
    action: z.literal("plan.save"),
    date: z.iso.date(),
    routineId: uuid.nullable(),
    rest: z.boolean(),
    notes: text,
  }),
  z.strictObject({
    action: z.literal("session.start"),
    routineId: uuid.optional(),
    repeatId: uuid.optional(),
    name: name.optional(),
  }),
  z.strictObject({
    action: z.enum([
      "session.pause",
      "session.resume",
      "session.finish",
      "session.discard",
    ]),
    ...sid,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("session.notes"),
    ...sid,
    name: name.optional(),
    notes: text,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("session.correct"),
    ...sid,
    name,
    notes: text,
    started: ms,
    ended: ms,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("session.exercise.configure"),
    ...sid,
    slotId: uuid,
    restSeconds: z.int().min(0).max(3600),
    notes: text,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("session.exercise.add"),
    ...confirm,
    ...sid,
    exerciseId: z.string().min(1).max(150),
  }),
  z.strictObject({
    action: z.literal("session.exercise.remove"),
    ...sid,
    slotId: uuid,
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("session.exercise.replace"),
    ...sid,
    slotId: uuid,
    exerciseId: z.string().min(1).max(150),
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("session.exercise.reorder"),
    ...sid,
    slots: z.array(uuid).max(30),
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("set.add"),
    ...sid,
    slotId: uuid,
    copyId: uuid.optional(),
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("set.edit"),
    ...sid,
    setId: uuid,
    patch: z.strictObject({
      ...prescription.partial().shape,
      state: z.enum(["pending", "complete", "skipped"]).optional(),
    }),
    ...confirm,
  }),
  z.strictObject({
    action: z.literal("set.remove"),
    ...sid,
    setId: uuid,
    ...confirm,
  }),
  z.strictObject({
    action: z.enum(["rest.start", "rest.adjust"]),
    ...sid,
    seconds: z.int().min(-3600).max(3600),
  }),
  z.strictObject({
    action: z.enum(["rest.pause", "rest.cancel", "rest.resume"]),
    ...sid,
  }),
]);
export type TrainingOperation = z.infer<typeof trainingOperation>;
export const localDay = (now = Date.now()) =>
  new Date(now + 19800000).toISOString().slice(0, 10);
export const emptyPrescription = () => ({
  kind: "working" as const,
  weight: null,
  reps: null,
  seconds: null,
  distance: null,
  rpe: null,
  rir: null,
});
export function trainingState(records: readonly unknown[]) {
  const rows = (records as TrainingRecord[]).filter(
      (r) => r?.kind === "training",
    ),
    byId = new Map(rows.map((r) => [r.id, r]));
  function of<T extends Entry["type"]>(type: T) {
    return rows.filter((r) => r.entry.type === type) as (TrainingRecord & {
      entry: Extract<Entry, { type: T }>;
    })[];
  }
  const control = of("control")[0];
  const library: Exercise[] = [
    ...exerciseLibrary,
    ...of("exercise").map((r) => ({ id: r.id, ...r.entry })),
  ];
  return {
    rows,
    byId,
    of,
    control,
    paused: control?.entry.paused ?? true,
    active: of("session").find((r) => r.id === control?.entry.active),
    library,
  };
}
export function sessionSets(
  records: readonly unknown[],
  id: string,
  slot?: string,
) {
  return trainingState(records)
    .of("set")
    .filter(
      (r) =>
        r.entry.sessionId === id &&
        !r.entry.deleted &&
        (!slot || r.entry.slotId === slot),
    )
    .sort(
      (a, b) => a.entry.ordinal - b.entry.ordinal || a.id.localeCompare(b.id),
    );
}
export function sessionDuration(
  s: Extract<Entry, { type: "session" }>,
  now = Date.now(),
) {
  if (s.mode === "retrospective")
    return s.durationMinutes == null ? null : s.durationMinutes * 60000;
  return Math.max(
    0,
    (s.ended ?? now) -
      (s.started ?? now) -
      s.pausedMs -
      (s.pausedAt ? now - s.pausedAt : 0),
  );
}
export function validateTrainingBatch(
  records: readonly unknown[],
  items: TrainingRecord[],
  now = Date.now(),
) {
  if (
    !items.length ||
    items.length > 256 ||
    new Set(items.map((x) => x.id)).size !== items.length
  )
    throw Error("Invalid training batch.");
  const state = trainingState(records),
    map = new Map(state.byId);
  for (const x of items) {
    trainingRecord.parse(x);
    map.set(x.id, x);
  }
  const next = trainingState([...map.values()]);
  const active = next
    .of("session")
    .filter((r) => ["active", "paused"].includes(r.entry.status));
  if (
    active.length > 1 ||
    (active.length && next.control?.entry.active !== active[0]?.id) ||
    (next.control?.entry.active &&
      !active.some((s) => s.id === next.control!.entry.active))
  )
    throw Error(
      "An unfinished workout already exists. Resume or finish it first.",
    );
  const requireConfirm = (x: TrainingRecord) => {
    if (!x.confirmed) throw Error("Confirm this change before saving.");
  };
  for (const x of items) {
    const e = x.entry,
      old = state.byId.get(x.id);
    if (old && (old.entry.type !== e.type || old.created !== x.created))
      throw Error("Record identity cannot change.");
    if (
      e.type === "control" &&
      (!old || (old.entry.type === "control" && old.entry.paused !== e.paused))
    )
      requireConfirm(x);
    if ((e.type === "routine" || e.type === "exercise") && e.archived)
      requireConfirm(x);
    if (e.type === "session") {
      if (
        (e.started !== null && e.started > now + 60000) ||
        (e.ended && e.ended > now + 60000)
      )
        throw Error("Workout times cannot be in the future.");
      if (
        e.mode === "retrospective" &&
        (e.workoutDate !== x.day || e.workoutDate > localDay(now))
      )
        throw Error("Choose the actual workout date, not a future date.");
      if (old?.entry.type === "session" && old.entry.mode !== e.mode)
        throw Error("Workout mode cannot change.");
      if (e.status === "active" && next.paused)
        throw Error("Training is paused. Restart training first.");
      if (
        old?.entry.type === "session" &&
        ["finished", "discarded"].includes(old.entry.status)
      ) {
        requireConfirm(x);
        if (!["finished", "discarded"].includes(e.status))
          throw Error("Repeat a finished workout as a new session.");
      }
      if (
        e.status === "discarded" ||
        (old?.entry.type === "session" &&
          old.entry.status !== e.status &&
          e.status === "finished")
      )
        requireConfirm(x);
      for (const snap of e.exercises) {
        const previous =
          old?.entry.type === "session"
            ? old.entry.exercises.find((s) => s.slotId === snap.slotId)
            : undefined;
        const definition = next.library.find((d) => d.id === snap.exerciseId);
        if (!definition) throw Error("Exercise reference is unavailable.");
        const expected =
          previous?.exerciseId === snap.exerciseId ? previous : definition;
        if (
          ["name", "mode", "primary", "secondary"].some(
            (k) =>
              JSON.stringify(snap[k as keyof typeof snap]) !==
              JSON.stringify(expected[k as keyof typeof expected]),
          )
        )
          throw Error("Exercise snapshot must match the library.");
      }
      if (old?.entry.type === "session")
        for (const prev of old.entry.exercises) {
          if (
            !e.exercises.some((s) => s.slotId === prev.slotId) &&
            sessionSets(records, x.id, prev.slotId).some(
              (s) => s.entry.state === "complete",
            )
          )
            requireConfirm(x);
        }
      if (
        e.status === "finished" &&
        !sessionSets([...map.values()], x.id).some(
          (s) => s.entry.state === "complete",
        )
      )
        throw Error(
          "Complete at least one set before finishing, or discard this workout.",
        );
    }
    if (e.type === "set" || e.type === "rest") {
      const parent = next.byId.get(e.sessionId);
      if (parent?.entry.type !== "session")
        throw Error("Workout is unavailable.");
      const previous = state.byId.get(e.sessionId);
      if (
        previous?.entry.type === "session" &&
        previous.entry.status === "finished"
      )
        requireConfirm(x);
      if (e.type === "rest" && parent.entry.status !== "active" && e.end)
        throw Error("Resume the workout before starting rest.");
      if (e.type === "set") {
        if (
          old?.entry.type === "set" &&
          (old.entry.sessionId !== e.sessionId ||
            old.entry.slotId !== e.slotId ||
            (old.entry.deleted && !e.deleted))
        )
          throw Error("Set identity cannot change.");
        if (
          e.deleted &&
          old?.entry.type === "set" &&
          old.entry.state === "complete"
        )
          requireConfirm(x);
        const ex = parent.entry.exercises.find((s) => s.slotId === e.slotId);
        if (!e.deleted && !ex)
          throw Error("Exercise is unavailable in this workout.");
        if (e.state === "complete" && ex) {
          if (["weight", "bodyweight", "assisted"].includes(ex.mode) && !e.reps)
            throw Error("Enter actual repetitions before completing the set.");
          if (["weight", "assisted"].includes(ex.mode) && e.weight === null)
            throw Error("Enter the load or assistance.");
          if (
            (ex.mode === "duration" && !e.seconds) ||
            (ex.mode === "distance" && !e.distance)
          )
            throw Error("Enter the actual duration or distance.");
        }
      }
    }
    if (e.type === "routine")
      for (const ex of e.exercises)
        if (!next.library.some((d) => d.id === ex.exerciseId))
          throw Error("Choose an existing exercise.");
    if (e.type === "schedule" || e.type === "plan") {
      for (const plan of e.type === "schedule" ? e.days : [e])
        if (
          plan.routineId &&
          !next
            .of("routine")
            .some((r) => r.id === plan.routineId && !r.entry.archived)
        )
          throw Error("Choose a saved routine.");
    }
  }
}
export function planTrainingOperation(
  records: readonly unknown[],
  input: unknown,
  now = Date.now(),
  newId: () => string = () => crypto.randomUUID(),
): TrainingRecord[] {
  const op = trainingOperation.parse(input),
    state = trainingState(records),
    items: TrainingRecord[] = [];
  function put(
    entry: Entry,
    id: string = newId(),
    old = state.byId.get(id),
    confirmed = false,
  ) {
    const r: TrainingRecord = {
      kind: "training",
      id,
      day:
        entry.type === "session" && entry.mode === "retrospective"
          ? entry.workoutDate!
          : (old?.day ?? localDay(now)),
      created: old?.created ?? now,
      revision: old?.revision ?? 0,
      entry: structuredClone(entry),
      ...(confirmed ? { confirmed: true as const } : {}),
    };
    items.push(r);
    return r;
  }
  function get<T extends Entry["type"]>(id: string, type: T) {
    const r = state.byId.get(id);
    if (!r || r.entry.type !== type) throw Error("Record not found.");
    return structuredClone(r) as TrainingRecord & {
      entry: Extract<Entry, { type: T }>;
    };
  }
  const confirmation = "confirm" in op && op.confirm === true;
  const control = () => ({
    ...(state.control?.entry ?? {
      type: "control" as const,
      paused: true,
      active: null,
    }),
  });
  const lib = (id: string) => {
    const x = state.library.find((e) => e.id === id);
    if (!x) throw Error("Exercise not found.");
    return x;
  };
  const snapshotExercise = (id: string): z.infer<typeof snap> => {
    const x = lib(id);
    return {
      slotId: newId(),
      exerciseId: id,
      name: x.name,
      mode: x.mode,
      primary: [...x.primary],
      secondary: [...x.secondary],
      restSeconds: 90,
      notes: "",
    };
  };
  function set(
    sessionId: string,
    slotId: string,
    ordinal: number,
    values: Partial<z.infer<typeof prescription>> = {},
  ) {
    return put(
      {
        type: "set",
        sessionId,
        slotId,
        ordinal,
        ...emptyPrescription(),
        ...values,
        state: "pending",
        completedAt: null,
        deleted: false,
      },
      newId(),
      undefined,
      confirmation,
    );
  }
  function rest(id: string, end: number | null, remaining = 0) {
    return put({ type: "rest", sessionId: id, end, remaining }, "rest-" + id);
  }
  function session(id: string) {
    const r = get(id, "session");
    if (r.entry.status === "discarded")
      throw Error("This workout was discarded.");
    if (r.entry.status === "finished" && !confirmation)
      throw Error("Confirm historical corrections.");
    return r;
  }
  switch (op.action) {
    case "workout.record": {
      const id = op.id ?? newId();
      if (state.byId.has(id))
        throw Error("Workout already exists. Edit the saved workout instead.");
      const exercises = op.workout.exercises.map((e) => ({
        ...snapshotExercise(e.exerciseId),
        notes: e.notes,
      }));
      put(
        {
          type: "session",
          name: op.workout.name,
          mode: "retrospective",
          workoutDate: op.workout.date,
          durationMinutes: op.workout.durationMinutes,
          started: null,
          ended: null,
          status: "finished",
          pausedAt: null,
          pausedMs: 0,
          notes: op.workout.notes,
          exercises,
        },
        id,
      );
      op.workout.exercises.forEach((e, i) =>
        e.sets.forEach((s, n) =>
          put({
            type: "set",
            sessionId: id,
            slotId: exercises[i]!.slotId,
            ordinal: n,
            ...s,
            completedAt: s.state === "complete" ? now : null,
            deleted: false,
          }),
        ),
      );
      break;
    }
    case "workout.correct": {
      const r = get(op.id, "session");
      if (r.entry.mode !== "retrospective")
        throw Error("Use the live session correction for timed workouts.");
      r.entry.workoutDate = op.date;
      r.entry.durationMinutes = op.durationMinutes;
      r.entry.name = op.name;
      r.entry.notes = op.notes;
      put(r.entry, r.id, r, confirmation);
      break;
    }

    case "control.set": {
      const c = control();
      c.paused = op.paused;
      put(c, "training-control", state.control, confirmation);
      if (op.paused && state.active?.entry.status === "active") {
        const r = get(state.active.id, "session");
        r.entry.status = "paused";
        r.entry.pausedAt = now;
        put(r.entry, r.id, r);
        const rt = state.byId.get("rest-" + r.id);
        rest(
          r.id,
          null,
          rt?.entry.type === "rest"
            ? rt.entry.end
              ? Math.max(0, rt.entry.end - now)
              : rt.entry.remaining
            : 0,
        );
      }
      break;
    }
    case "exercise.save":
      put(
        { type: "exercise", ...op.exercise },
        op.id ?? newId(),
        op.id ? state.byId.get(op.id) : undefined,
        confirmation,
      );
      break;
    case "exercise.delete": {
      const r = get(op.id, "exercise");
      r.entry.archived = true;
      put(r.entry, r.id, r, confirmation);
      break;
    }
    case "routine.save":
      put(
        { type: "routine", ...op.routine },
        op.id ?? newId(),
        op.id ? state.byId.get(op.id) : undefined,
        confirmation,
      );
      break;
    case "routine.duplicate": {
      const r = get(op.id, "routine");
      put({
        ...r.entry,
        name: op.name ?? r.entry.name + " copy",
        archived: false,
      });
      break;
    }
    case "routine.delete": {
      const r = get(op.id, "routine");
      r.entry.archived = true;
      put(r.entry, r.id, r, confirmation);
      break;
    }
    case "routine.fromSession": {
      const r = get(op.id, "session");
      if (r.entry.status !== "finished")
        throw Error("Finish the workout first.");
      const exercises = r.entry.exercises
        .map((e) => ({
          exerciseId: e.exerciseId,
          restSeconds: e.restSeconds,
          notes: e.notes,
          sets: sessionSets(records, r.id, e.slotId)
            .filter((s) => s.entry.state === "complete")
            .map(
              (s) =>
                Object.fromEntries(
                  Object.keys(emptyPrescription()).map((k) => [
                    k,
                    s.entry[k as keyof typeof s.entry],
                  ]),
                ) as z.infer<typeof prescription>,
            ),
        }))
        .filter((e) => e.sets.length);
      put({
        type: "routine",
        name: op.name,
        split: "Custom",
        notes: r.entry.notes,
        exercises,
        archived: false,
      });
      break;
    }
    case "schedule.save":
      put({ type: "schedule", days: op.days }, "training-schedule");
      break;
    case "plan.save":
      put(
        {
          type: "plan",
          date: op.date,
          routineId: op.routineId,
          rest: op.rest,
          notes: op.notes,
        },
        "training-plan-" + op.date,
      );
      break;
    case "session.start": {
      if (state.paused)
        throw Error("Training is paused. Restart training first.");
      if (state.active)
        throw Error("Resume or finish your current workout first.");
      let plan: z.infer<typeof target>[] = [],
        name = op.name ?? "Workout";
      if (op.routineId) {
        const r = get(op.routineId, "routine");
        if (r.entry.archived) throw Error("This routine was deleted.");
        plan = r.entry.exercises;
        name = op.name ?? r.entry.name;
      }
      if (op.repeatId) {
        const r = get(op.repeatId, "session");
        if (r.entry.status !== "finished")
          throw Error("Choose a completed workout.");
        name = op.name ?? r.entry.name;
        plan = r.entry.exercises
          .map((e) => ({
            exerciseId: e.exerciseId,
            restSeconds: e.restSeconds,
            notes: e.notes,
            sets: sessionSets(records, r.id, e.slotId)
              .filter((s) => s.entry.state === "complete")
              .map((s) => ({
                ...emptyPrescription(),
                weight: s.entry.weight,
                reps: s.entry.reps,
                seconds: s.entry.seconds,
                distance: s.entry.distance,
                kind: s.entry.kind,
              })),
          }))
          .filter((x) => x.sets.length);
      }
      const id = newId(),
        exercises = plan.map((e) => ({
          ...snapshotExercise(e.exerciseId),
          restSeconds: e.restSeconds,
          notes: e.notes,
        }));
      put({ ...control(), active: id }, "training-control");
      put(
        {
          type: "session",
          name,
          started: now,
          ended: null,
          status: "active",
          pausedAt: null,
          pausedMs: 0,
          notes: "",
          exercises,
        },
        id,
      );
      plan.forEach((e, i) =>
        e.sets.forEach((p, n) => set(id, exercises[i]!.slotId, n, p)),
      );
      break;
    }
    case "session.pause":
    case "session.resume":
    case "session.finish":
    case "session.discard": {
      const r = session(op.id),
        e = r.entry;
      if (e.status === "finished")
        throw Error("Repeat a completed workout as a new session.");
      if (op.action === "session.pause") {
        if (e.status !== "active") throw Error("Workout is already paused.");
        e.status = "paused";
        e.pausedAt = now;
        const rt = state.byId.get("rest-" + r.id);
        rest(
          r.id,
          null,
          rt?.entry.type === "rest"
            ? rt.entry.end
              ? Math.max(0, rt.entry.end - now)
              : rt.entry.remaining
            : 0,
        );
      } else if (op.action === "session.resume") {
        if (e.status !== "paused") throw Error("Workout is already running.");
        if (state.paused) throw Error("Restart training first.");
        e.pausedMs += Math.max(0, now - (e.pausedAt ?? now));
        e.pausedAt = null;
        e.status = "active";
        const rt = state.byId.get("rest-" + r.id);
        if (rt?.entry.type === "rest" && rt.entry.remaining)
          rest(r.id, now + rt.entry.remaining);
      } else {
        e.pausedMs += e.pausedAt ? Math.max(0, now - e.pausedAt) : 0;
        e.pausedAt = null;
        e.ended = now;
        e.status = op.action === "session.finish" ? "finished" : "discarded";
        if (e.status === "finished")
          for (const pending of sessionSets(records, r.id)
            .filter((s) => s.entry.state === "pending")
            .map((s) => structuredClone(s))) {
            pending.entry.state = "skipped";
            put(pending.entry, pending.id, pending, confirmation);
          }
        put({ ...control(), active: null }, "training-control");
        rest(r.id, null);
      }
      put(e, r.id, r, confirmation);
      break;
    }
    case "session.notes": {
      const r = session(op.id);
      r.entry.name = op.name ?? r.entry.name;
      r.entry.notes = op.notes;
      put(r.entry, r.id, r, confirmation);
      break;
    }
    case "session.correct": {
      const r = get(op.id, "session");
      if (r.entry.mode === "retrospective")
        throw Error("Use workout.correct for a retrospective workout.");
      if (r.entry.status !== "finished")
        throw Error("Choose a completed workout.");
      r.entry.name = op.name;
      r.entry.notes = op.notes;
      r.entry.started = op.started;
      r.entry.ended = op.ended;
      r.entry.pausedMs = Math.min(
        r.entry.pausedMs,
        Math.max(0, op.ended - op.started),
      );
      put(r.entry, r.id, r, confirmation);
      break;
    }
    case "session.exercise.configure":
    case "session.exercise.add":
    case "session.exercise.remove":
    case "session.exercise.replace":
    case "session.exercise.reorder": {
      const r = session(op.id);
      if (op.action === "session.exercise.configure") {
        const ex = r.entry.exercises.find((e) => e.slotId === op.slotId);
        if (!ex) throw Error("Exercise not found.");
        ex.restSeconds = op.restSeconds;
        ex.notes = op.notes;
      } else if (op.action === "session.exercise.add") {
        const ex = snapshotExercise(op.exerciseId);
        r.entry.exercises.push(ex);
        set(r.id, ex.slotId, 0);
      } else if (op.action === "session.exercise.reorder") {
        if (
          op.slots.length !== r.entry.exercises.length ||
          new Set(op.slots).size !== op.slots.length
        )
          throw Error("Exercise order must include every exercise once.");
        r.entry.exercises = op.slots.map((id) => {
          const e = r.entry.exercises.find((x) => x.slotId === id);
          if (!e) throw Error("Exercise not found.");
          return e;
        });
      } else {
        const i = r.entry.exercises.findIndex((x) => x.slotId === op.slotId);
        if (i < 0) throw Error("Exercise not found.");
        for (const s of sessionSets(records, r.id, op.slotId).map((r) =>
          structuredClone(r),
        )) {
          s.entry.deleted = true;
          put(s.entry, s.id, s, confirmation);
        }
        r.entry.exercises.splice(i, 1);
        if (op.action === "session.exercise.replace") {
          const ex = snapshotExercise(op.exerciseId);
          r.entry.exercises.splice(i, 0, ex);
          set(r.id, ex.slotId, 0);
        }
      }
      put(r.entry, r.id, r, confirmation);
      break;
    }
    case "set.add": {
      const r = session(op.id);
      if (!r.entry.exercises.some((e) => e.slotId === op.slotId))
        throw Error("Exercise not found.");
      const list = sessionSets(records, r.id, op.slotId),
        copy = op.copyId ? get(op.copyId, "set").entry : emptyPrescription();
      const data = Object.fromEntries(
        Object.keys(emptyPrescription()).map((k) => [
          k,
          copy[k as keyof typeof copy],
        ]),
      ) as z.infer<typeof prescription>;
      const item = set(
        r.id,
        op.slotId,
        Math.max(-1, ...list.map((s) => s.entry.ordinal)) + 1,
        data,
      );
      if (confirmation) item.confirmed = true;
      break;
    }
    case "set.edit":
    case "set.remove": {
      const parent = session(op.id),
        s = get(op.setId, "set");
      if (s.entry.sessionId !== parent.id || s.entry.deleted)
        throw Error("Set not found.");
      const was = s.entry.state;
      if (op.action === "set.remove") s.entry.deleted = true;
      else {
        Object.assign(s.entry, op.patch);
        s.entry.completedAt =
          s.entry.state === "complete" ? (s.entry.completedAt ?? now) : null;
      }
      put(s.entry, s.id, s, confirmation);
      if (
        op.action === "set.edit" &&
        was !== "complete" &&
        s.entry.state === "complete" &&
        parent.entry.status === "active"
      ) {
        const ex = parent.entry.exercises.find(
          (e) => e.slotId === s.entry.slotId,
        )!;
        rest(parent.id, ex.restSeconds ? now + ex.restSeconds * 1000 : null);
      }
      break;
    }
    case "rest.start":
    case "rest.adjust":
    case "rest.pause":
    case "rest.cancel":
    case "rest.resume": {
      const parent = session(op.id),
        old = state.byId.get("rest-" + op.id),
        remaining =
          old?.entry.type === "rest"
            ? old.entry.end
              ? Math.max(0, old.entry.end - now)
              : old.entry.remaining
            : 0;
      if (op.action === "rest.resume") {
        if (parent.entry.status !== "active")
          throw Error("Resume the workout first.");
        rest(parent.id, remaining > 0 ? now + remaining : null);
      } else if (op.action === "rest.cancel") rest(parent.id, null);
      else if (op.action === "rest.pause") rest(parent.id, null, remaining);
      else {
        if (parent.entry.status !== "active")
          throw Error("Resume the workout first.");
        const seconds = "seconds" in op ? op.seconds : 0;
        const n =
          op.action === "rest.start"
            ? seconds * 1000
            : remaining + seconds * 1000;
        rest(parent.id, n > 0 ? now + Math.min(3600000, n) : null);
      }
      break;
    }
  }
  validateTrainingBatch(records, items, now);
  return items;
}
export function plannedWorkout(records: readonly unknown[], date = localDay()) {
  const state = trainingState(records),
    override = state.of("plan").find((r) => r.entry.date === date)?.entry;
  const weekly = state
    .of("schedule")[0]
    ?.entry.days.find((x) => x.day === new Date(date + "T00:00Z").getUTCDay());
  const plan = override ?? weekly;
  if (!plan || (!plan.rest && !plan.routineId)) return null;
  const routine = state
    .of("routine")
    .find((r) => r.id === plan.routineId && !r.entry.archived);
  return {
    rest: plan.rest,
    routine: routine ?? null,
    notes: plan.notes,
    name: plan.rest
      ? "Rest day"
      : (routine?.entry.name ?? "Routine unavailable"),
    date,
  };
}
export function sessionDay(
  r: TrainingRecord & { entry: Extract<Entry, { type: "session" }> },
) {
  return r.entry.mode === "retrospective"
    ? r.entry.workoutDate!
    : localDay(r.entry.started!);
}
export function trainingAnalytics(
  records: readonly unknown[],
  now = Date.now(),
) {
  const state = trainingState(records),
    sessions = state
      .of("session")
      .filter((r) => r.entry.status === "finished")
      .sort(
        (a, b) =>
          sessionDay(a).localeCompare(sessionDay(b)) ||
          (a.entry.started ?? a.created) - (b.entry.started ?? b.created),
      ),
    prs: Record<
      string,
      {
        name: string;
        weight: number;
        reps: number;
        seconds: number;
        distance: number;
        estimated1rm: number;
        points: {
          date: string;
          at: number | null;
          weight: number;
          reps: number;
          volume: number;
          seconds: number;
          distance: number;
        }[];
      }
    > = {};
  const history = sessions.map((r) => {
    let volume = 0,
      count = 0;
    for (const ex of r.entry.exercises) {
      const sets = sessionSets(records, r.id, ex.slotId).filter(
        (s) => s.entry.state === "complete",
      );
      if (!sets.length) continue;
      count += sets.length;
      const working = sets.filter((s) => s.entry.kind !== "warmup");
      const weighted = ["weight", "bodyweight"].includes(ex.mode)
        ? working
        : [];
      const v = weighted.reduce(
        (s, r) => s + (r.entry.weight ?? 0) * (r.entry.reps ?? 0),
        0,
      );
      volume += v;
      const strength = ex.mode === "weight" ? weighted : [];
      const estimate = Math.max(
        0,
        ...strength
          .filter((s) => (s.entry.reps ?? 0) >= 1 && (s.entry.reps ?? 0) <= 12)
          .map((s) =>
            s.entry.reps === 1
              ? (s.entry.weight ?? 0)
              : (s.entry.weight ?? 0) * (1 + (s.entry.reps ?? 0) / 30),
          ),
      );
      const values = {
        date: sessionDay(r),
        at: r.entry.started,
        weight: Math.max(0, ...weighted.map((s) => s.entry.weight ?? 0)),
        reps: Math.max(0, ...working.map((s) => s.entry.reps ?? 0)),
        seconds: Math.max(0, ...working.map((s) => s.entry.seconds ?? 0)),
        distance: Math.max(0, ...working.map((s) => s.entry.distance ?? 0)),
        volume: v,
      };
      const pr = (prs[ex.exerciseId] ??= {
        name: ex.name,
        weight: 0,
        reps: 0,
        seconds: 0,
        distance: 0,
        estimated1rm: 0,
        points: [],
      });
      for (const k of ["weight", "reps", "seconds", "distance"] as const)
        pr[k] = Math.max(pr[k], values[k]);
      pr.estimated1rm = Math.max(pr.estimated1rm, estimate);
      pr.points.push(values);
    }
    return {
      record: r,
      date: sessionDay(r),
      volume,
      sets: count,
      duration: sessionDuration(r.entry, now),
    };
  });
  const day = localDay(now),
    date = new Date(day + "T00:00Z"),
    start = new Date(+date - ((date.getUTCDay() + 6) % 7) * 86400000)
      .toISOString()
      .slice(0, 10);
  return {
    history,
    prs,
    week: history.filter((x) => x.date >= start && x.date <= day).length,
    month: history.filter((x) => x.date.slice(0, 7) === day.slice(0, 7)).length,
    volume: history.reduce((s, h) => s + h.volume, 0),
  };
}
export function muscleDistribution(
  records: readonly unknown[],
  range = "today",
  now = Date.now(),
) {
  const state = trainingState(records),
    today = localDay(now),
    from = localDay(now - 6 * 86400000),
    groups: Record<
      number,
      {
        primary: number;
        secondary: number;
        logs: { name: string; date: string; sets: number; sessionId: string }[];
      }
    > = {};
  for (const r of state
    .of("session")
    .filter((r) => r.entry.status !== "discarded")) {
    const date = sessionDay(r);
    if (
      (range === "today" && date !== today) ||
      (range === "week" && (date < from || date > today))
    )
      continue;
    for (const ex of r.entry.exercises) {
      const count = sessionSets(records, r.id, ex.slotId).filter(
        (s) => s.entry.state === "complete",
      ).length;
      if (!count) continue;
      for (const [kind, ids] of [
        ["primary", ex.primary],
        ["secondary", ex.secondary],
      ] as const)
        for (const id of ids) {
          const g = (groups[id] ??= { primary: 0, secondary: 0, logs: [] });
          g[kind] += count;
          g.logs.push({ name: ex.name, date, sets: count, sessionId: r.id });
        }
    }
  }
  return groups;
}
export function operationResource(action: string) {
  if (
    action.startsWith("workout.") ||
    action.startsWith("set.") ||
    action.startsWith("session.")
  )
    return "session";
  if (action.startsWith("rest.")) return "rest";
  if (action.startsWith("plan.") || action.startsWith("schedule."))
    return "schedule";
  return action.split(".")[0]!;
}
