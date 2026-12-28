import { z } from "zod";
export const project = z.enum([
  "korvio",
  "zipora",
  "submitfarm",
  "careerradar",
  "inklayer",
  "jobs",
]);
export type Project = z.infer<typeof project>;
const date = z.iso.date();
const instant = z.iso
  .datetime({ offset: true })
  .refine((s) => Number.isFinite(Date.parse(s)));
const description = (max: number) => z.string().trim().min(1).max(max);
export const inputs = {
  water: z.strictObject({ ml: z.int().min(1).max(10000), at: instant }),
  sleep: z
    .strictObject({ start: instant, end: instant })
    .refine((v) => Date.parse(v.end) > Date.parse(v.start)),
  tasks: z.strictObject({
    title: description(300),
    due: date.optional(),
    project: project.optional(),
  }),
  notes: z.strictObject({
    body: description(4000),
    day: date,
    project: project.optional(),
  }),
  payments: z.strictObject({
    party: description(160),
    paise: z.int().positive(),
    direction: z.enum(["in", "out"]),
    due: date.optional(),
    project: project.optional(),
  }),
};
export type Resource = keyof typeof inputs;
export type Scope = `${Resource}:${"read" | "write"}`;
export type Command = {
  [R in Resource]: { resource: R; data: z.infer<(typeof inputs)[R]> };
}[Resource];
export function parseCommand(resource: Resource, raw: unknown): Command {
  return { resource, data: inputs[resource].parse(raw) } as Command;
}
export const page = z.strictObject({
  limit: z
    .string()
    .regex(/^(?:[1-9]|[1-4][0-9]|50)$/)
    .default("20")
    .transform(Number),
});
export const stepReading = z.strictObject({
  source: z.literal("apple-health-merged-day"),
  day: date,
  zone: z.string().min(1).max(80),
  total: z.int().nonnegative(),
  measuredAt: instant,
});
export type StepReading = z.infer<typeof stepReading>;
export const mailSignal = z.strictObject({
  account: z.enum(["korvio", "personal"]),
  messageId: description(256),
  category: description(80),
  priority: z.enum(["high", "low"]),
  updatedAt: instant,
});
export const taskEdit = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  completed: z.boolean(),
});
export const changesQuery = z.strictObject({
  after: z.int().nonnegative(),
  limit: z.int().min(1).max(100),
});
export const launch = {
  requiredDodoProject: "zipora",
  assistant: "Muse",
  clients: ["pwa", "windows"],
} as const;
