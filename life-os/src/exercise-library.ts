export const muscleNames = [
  "",
  "Chest",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Abdominals",
  "Obliques",
  "Trapezius",
  "Lats",
  "Serratus",
  "Glutes",
  "Quadriceps",
  "Adductors",
  "Hamstrings",
  "Calves",
  "Shins",
  "Neck",
  "Upper back",
  "Hip flexors",
];
export type Mode =
  "weight" | "bodyweight" | "assisted" | "duration" | "distance";
export type Exercise = {
  id: string;
  name: string;
  equipment: string;
  primary: number[];
  secondary: number[];
  mode: Mode;
  instructions: string;
  pattern: string;
};
const guide: Record<string, string> = {
  press:
    "Set the bench or handles so the joints move comfortably. Brace, press through a controlled range, then lower without bouncing. Keep wrists aligned with the load.",
  fly: "Use a comfortable shoulder position and a slight elbow bend. Bring the arms together without changing the elbow angle, then return under control. Avoid forcing the stretch.",
  row: "Keep your trunk supported or braced. Pull the elbows back without jerking, then extend the arms under control. Adjust the setup to your range of motion.",
  pull: "Set the grip and assistance as needed. Pull with controlled shoulder and elbow movement, then lower without swinging. Keep the range comfortable.",
  squat:
    "Set a stable stance and brace. Bend the knees and hips together to a controlled depth, then stand without bouncing. Keep the load balanced over your feet.",
  hinge:
    "Brace your trunk, move through the hips with a slight knee bend, and keep the load close. Return by extending the hips. Stop the descent before your back position changes.",
  lunge:
    "Choose a stable stance and support if needed. Lower under control with the working knee tracking comfortably, then press through the foot to return.",
  curl: "Keep the upper arm steady. Bend the elbow through a comfortable range, then extend under control. Avoid using trunk momentum.",
  extend:
    "Use a stable shoulder position. Straighten the elbow without swinging, then bend under control. Adjust the setup if the elbow or shoulder feels uncomfortable.",
  raise:
    "Use a manageable load and stable trunk. Raise through a comfortable range without shrugging or swinging, then lower slowly.",
  leg: "Adjust the machine supports to align with your joints. Move through a comfortable range and control the return. Avoid striking the weight stack.",
  calf: "Use a stable support. Raise the heels, pause briefly, then lower under control through a comfortable ankle range.",
  core: "Brace comfortably and breathe throughout the movement. Move slowly through the intended range without forcing the neck or lower back.",
  hold: "Set a stable supported position, brace and breathe normally. Hold only while you can maintain the intended position, then stop under control.",
  cardio:
    "Adjust the equipment or route to a safe starting setup. Build pace gradually and maintain controlled movement. Log the actual elapsed time or distance you completed.",
};
const exercises: Exercise[] = [];
function add(
  group: string,
  primary: number[],
  secondary: number[],
  pattern: string,
  items: string[],
  mode: Mode = "weight",
) {
  for (const item of items) {
    const [name, equipment] = item.split("|") as [string, string];
    exercises.push({
      id: name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, ""),
      name,
      equipment,
      primary,
      secondary,
      pattern,
      instructions: guide[pattern]!,
      mode,
    });
  }
}
add("Chest", [1], [2, 4], "press", [
  "Barbell Bench Press|Barbell",
  "Incline Barbell Bench Press|Barbell",
  "Dumbbell Bench Press|Dumbbell",
  "Incline Dumbbell Press|Dumbbell",
  "Decline Dumbbell Press|Dumbbell",
  "Machine Chest Press|Machine",
  "Smith Machine Bench Press|Smith machine",
  "Cable Chest Press|Cable",
]);
add("Chest", [1], [2, 10], "fly", [
  "Dumbbell Fly|Dumbbell",
  "Incline Dumbbell Fly|Dumbbell",
  "Cable Fly|Cable",
  "Low-to-High Cable Fly|Cable",
  "Pec Deck Fly|Machine",
]);
add(
  "Chest",
  [1],
  [4, 2, 6],
  "press",
  [
    "Push-up|Bodyweight",
    "Incline Push-up|Bodyweight",
    "Decline Push-up|Bodyweight",
  ],
  "bodyweight",
);
add("Back", [9, 18], [3, 5, 8], "row", [
  "Barbell Bent-over Row|Barbell",
  "One-arm Dumbbell Row|Dumbbell",
  "Chest-supported Dumbbell Row|Dumbbell",
  "Seated Cable Row|Cable",
  "T-bar Row|Machine",
  "Machine Row|Machine",
  "Meadows Row|Landmine",
]);
add("Back", [9], [3, 18], "pull", [
  "Lat Pulldown|Cable",
  "Close-grip Lat Pulldown|Cable",
  "Straight-arm Pulldown|Cable",
  "Machine Pullover|Machine",
]);
add(
  "Back",
  [9],
  [3, 18, 5],
  "pull",
  ["Pull-up|Bodyweight", "Chin-up|Bodyweight", "Inverted Row|Bodyweight"],
  "bodyweight",
);
add(
  "Back",
  [9],
  [3, 18],
  "pull",
  ["Assisted Pull-up|Assisted machine"],
  "assisted",
);
add("Shoulders", [2], [4, 8], "press", [
  "Barbell Overhead Press|Barbell",
  "Seated Dumbbell Shoulder Press|Dumbbell",
  "Arnold Press|Dumbbell",
  "Machine Shoulder Press|Machine",
  "Landmine Press|Landmine",
]);
add("Shoulders", [2], [8], "raise", [
  "Dumbbell Lateral Raise|Dumbbell",
  "Cable Lateral Raise|Cable",
  "Dumbbell Front Raise|Dumbbell",
  "Reverse Pec Deck|Machine",
  "Rear Delt Dumbbell Fly|Dumbbell",
]);
add("Back", [18, 2], [8], "row", ["Face Pull|Cable"]);
add("Back", [8], [5], "raise", [
  "Dumbbell Shrug|Dumbbell",
  "Barbell Shrug|Barbell",
]);
add("Biceps", [3], [5], "curl", [
  "Barbell Curl|Barbell",
  "EZ-bar Curl|EZ bar",
  "Dumbbell Curl|Dumbbell",
  "Hammer Curl|Dumbbell",
  "Incline Dumbbell Curl|Dumbbell",
  "Preacher Curl|Machine",
  "Cable Curl|Cable",
  "Concentration Curl|Dumbbell",
  "Reverse Curl|EZ bar",
]);
add("Triceps", [4], [2], "extend", [
  "Cable Triceps Pushdown|Cable",
  "Overhead Cable Extension|Cable",
  "Dumbbell Overhead Triceps Extension|Dumbbell",
  "EZ-bar Skull Crusher|EZ bar",
  "Dumbbell Kickback|Dumbbell",
]);
add("Triceps", [4], [1, 2], "press", ["Close-grip Bench Press|Barbell"]);
add(
  "Triceps",
  [4],
  [1, 2],
  "press",
  ["Parallel-bar Dip|Bodyweight", "Bench Dip|Bodyweight"],
  "bodyweight",
);
add(
  "Triceps",
  [4],
  [1, 2],
  "press",
  ["Assisted Dip|Assisted machine"],
  "assisted",
);
add("Forearms", [5], [], "curl", [
  "Wrist Curl|Dumbbell",
  "Reverse Wrist Curl|Dumbbell",
  "Barbell Wrist Curl|Barbell",
]);
add(
  "Forearms",
  [5],
  [8, 6],
  "hold",
  ["Farmer Carry Hold|Dumbbell"],
  "duration",
);
add("Forearms", [5], [9], "hold", ["Dead Hang|Bodyweight"], "duration");
add("Quadriceps", [12], [11, 13, 6], "squat", [
  "Barbell Back Squat|Barbell",
  "Barbell Front Squat|Barbell",
  "Goblet Squat|Dumbbell",
  "Hack Squat|Machine",
  "Leg Press|Machine",
  "Smith Machine Squat|Smith machine",
]);
add("Quadriceps", [12], [], "leg", ["Leg Extension|Machine"]);
add("Quadriceps", [12], [11, 14], "lunge", [
  "Bulgarian Split Squat|Dumbbell",
  "Dumbbell Reverse Lunge|Dumbbell",
  "Dumbbell Walking Lunge|Dumbbell",
  "Dumbbell Step-up|Dumbbell",
]);
add(
  "Quadriceps",
  [12],
  [11, 6],
  "squat",
  ["Bodyweight Squat|Bodyweight"],
  "bodyweight",
);
add("Hamstrings", [14], [11, 18, 5], "hinge", [
  "Romanian Deadlift|Barbell",
  "Dumbbell Romanian Deadlift|Dumbbell",
  "Conventional Deadlift|Barbell",
  "Trap-bar Deadlift|Trap bar",
  "Good Morning|Barbell",
  "Single-leg Romanian Deadlift|Dumbbell",
]);
add("Hamstrings", [14], [], "leg", [
  "Seated Leg Curl|Machine",
  "Lying Leg Curl|Machine",
  "Standing Leg Curl|Machine",
]);
add("Hamstrings", [14], [11], "leg", ["Nordic Curl|Bodyweight"], "bodyweight");
add("Glutes", [11], [14, 6], "hinge", [
  "Barbell Hip Thrust|Barbell",
  "Dumbbell Glute Bridge|Dumbbell",
  "Cable Pull-through|Cable",
  "Cable Glute Kickback|Cable",
  "Sumo Deadlift|Barbell",
]);
add("Glutes", [11], [13], "leg", ["Hip Abduction|Machine"]);
add(
  "Glutes",
  [11],
  [14],
  "hinge",
  ["Bodyweight Glute Bridge|Bodyweight"],
  "bodyweight",
);
add("Adductors", [13], [], "leg", ["Hip Adduction|Machine"]);
add("Calves", [15], [], "calf", [
  "Standing Calf Raise|Machine",
  "Seated Calf Raise|Machine",
  "Leg Press Calf Raise|Machine",
  "Dumbbell Calf Raise|Dumbbell",
]);
add(
  "Calves",
  [15],
  [],
  "calf",
  ["Single-leg Bodyweight Calf Raise|Bodyweight"],
  "bodyweight",
);
add("Shins", [16], [], "raise", ["Tibialis Raise|Bodyweight"], "bodyweight");
add(
  "Core",
  [6],
  [7, 19],
  "core",
  [
    "Crunch|Bodyweight",
    "Reverse Crunch|Bodyweight",
    "Hanging Knee Raise|Bodyweight",
    "Hanging Leg Raise|Bodyweight",
    "Dead Bug|Bodyweight",
    "Ab Wheel Rollout|Ab wheel",
  ],
  "bodyweight",
);
add("Core", [6], [7], "core", [
  "Cable Crunch|Cable",
  "Machine Ab Crunch|Machine",
]);
add("Core", [7], [6], "core", ["Cable Woodchop|Cable", "Pallof Press|Cable"]);
add(
  "Core",
  [6],
  [7, 10],
  "hold",
  ["Plank|Bodyweight", "Hollow Body Hold|Bodyweight"],
  "duration",
);
add("Core", [7], [6], "hold", ["Side Plank|Bodyweight"], "duration");
add(
  "Cardio",
  [],
  [],
  "cardio",
  [
    "Treadmill Run|Treadmill",
    "Outdoor Run|None",
    "Treadmill Walk|Treadmill",
    "Outdoor Walk|None",
    "Stationary Bike|Bike",
    "Outdoor Cycling|Bike",
    "Rowing Ergometer|Rower",
    "Elliptical|Elliptical",
  ],
  "distance",
);
add(
  "Cardio",
  [],
  [],
  "cardio",
  ["Stair Climber|Stair climber", "Jump Rope|Jump rope", "Air Bike|Bike"],
  "duration",
);
export const exerciseLibrary: readonly Exercise[] = exercises;
export const exerciseGroups = [
  ["Chest", 1],
  ["Back", 9],
  ["Shoulders", 2],
  ["Biceps", 3],
  ["Triceps", 4],
  ["Forearms", 5],
  ["Quadriceps", 12],
  ["Hamstrings", 14],
  ["Glutes", 11],
  ["Calves", 15],
  ["Core", 6],
  ["Cardio", 0],
] as const;
export const equipmentOptions = [
  ...new Set(exercises.map((x) => x.equipment)),
].sort();
export const templateDefinitions = [
  {
    name: "Push",
    exercises: [
      "barbell-bench-press",
      "incline-dumbbell-press",
      "dumbbell-lateral-raise",
      "cable-triceps-pushdown",
    ],
  },
  {
    name: "Pull",
    exercises: [
      "lat-pulldown",
      "seated-cable-row",
      "face-pull",
      "dumbbell-curl",
    ],
  },
  {
    name: "Legs",
    exercises: [
      "barbell-back-squat",
      "romanian-deadlift",
      "leg-extension",
      "seated-leg-curl",
      "standing-calf-raise",
    ],
  },
  {
    name: "Upper",
    exercises: [
      "dumbbell-bench-press",
      "one-arm-dumbbell-row",
      "seated-dumbbell-shoulder-press",
      "dumbbell-curl",
    ],
  },
  {
    name: "Lower",
    exercises: [
      "goblet-squat",
      "dumbbell-romanian-deadlift",
      "dumbbell-step-up",
      "seated-calf-raise",
    ],
  },
  {
    name: "Full body",
    exercises: [
      "goblet-squat",
      "dumbbell-bench-press",
      "seated-cable-row",
      "plank",
    ],
  },
];
