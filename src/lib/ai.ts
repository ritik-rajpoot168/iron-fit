import Anthropic from "@anthropic-ai/sdk";
import type { DaySchedule, UserProfile, WorkoutPlan } from "@/types";
import { calculateTargets } from "@/lib/fitness";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const titleVerbs = ["Forge", "Prime", "Pulse", "Apex", "Vector", "Momentum", "Foundation", "Engine"];

const equipmentAliases: Record<string, string> = {
  Gym: "Full Gym",
  Home: "Home Gym",
};

const pools = {
  "No Equipment": {
    Chest: ["Tempo Push-Up", "Incline Push-Up", "Wide Push-Up", "Knee Push-Up"],
    Back: ["Prone Y-T-W Raise", "Reverse Snow Angel", "Towel Row Isometric", "Superman Hold"],
    Arms: ["Close-Grip Push-Up", "Triceps Dip", "Bear Crawl Shoulder Tap", "Plank Reach"],
    Legs: ["Bodyweight Squat", "Reverse Lunge", "Split Squat", "Glute Bridge"],
    Core: ["Dead Bug", "Plank", "Side Plank", "Hollow Hold"],
    Mobility: ["World's Greatest Stretch", "Hip 90/90 Switch", "Thoracic Rotation", "Cossack Squat"],
  },
  "Resistance Bands": {
    Chest: ["Band Chest Press", "Band Fly", "Push-Up", "Band Incline Press"],
    Back: ["Band Row", "Band Lat Pulldown", "Band Pull-Apart", "Band Face Pull"],
    Arms: ["Band Curl", "Band Triceps Pressdown", "Band Hammer Curl", "Band Overhead Extension"],
    Legs: ["Band Squat", "Band Romanian Deadlift", "Band Lateral Walk", "Band Glute Bridge"],
    Core: ["Band Pallof Press", "Dead Bug", "Band Woodchop", "Side Plank"],
    Mobility: ["Band Shoulder Dislocate", "Hip Flexor Stretch", "Band Hamstring Stretch", "Ankle Rocker"],
  },
  Dumbbells: {
    Chest: ["Dumbbell Bench Press", "Dumbbell Floor Press", "Dumbbell Fly", "Push-Up"],
    Back: ["One-Arm Dumbbell Row", "Dumbbell Pullover", "Chest-Supported Row", "Dumbbell Rear Delt Raise"],
    Arms: ["Dumbbell Curl", "Hammer Curl", "Overhead Triceps Extension", "Dumbbell Skull Crusher"],
    Legs: ["Goblet Squat", "Dumbbell Romanian Deadlift", "Dumbbell Lunge", "Dumbbell Step-Up"],
    Core: ["Weighted Dead Bug", "Dumbbell Side Bend", "Renegade Row", "Weighted Plank Pull"],
    Mobility: ["Loaded Deep Squat Hold", "Dumbbell Halo", "Hip Airplane", "Thoracic Opener"],
  },
  "Home Gym": {
    Chest: ["Dumbbell Bench Press", "Push-Up", "Incline Dumbbell Press", "Resistance Band Fly"],
    Back: ["Dumbbell Row", "Band Row", "Pull-Up or Assisted Pull-Up", "Face Pull"],
    Arms: ["Dumbbell Curl", "Band Pressdown", "Hammer Curl", "Bench Dip"],
    Legs: ["Goblet Squat", "Romanian Deadlift", "Split Squat", "Hip Thrust"],
    Core: ["Pallof Press", "Plank", "Hanging Knee Raise", "Dead Bug"],
    Mobility: ["90/90 Hip Switch", "Couch Stretch", "Shoulder CAR", "Ankle Mobility Drill"],
  },
  "Full Gym": {
    Chest: ["Bench Press", "Incline Dumbbell Press", "Cable Fly", "Machine Chest Press"],
    Back: ["Lat Pulldown", "Seated Cable Row", "Chest-Supported Row", "Face Pull"],
    Arms: ["EZ-Bar Curl", "Cable Triceps Pressdown", "Incline Curl", "Rope Hammer Curl"],
    Legs: ["Squat or Leg Press", "Romanian Deadlift", "Leg Curl", "Walking Lunge"],
    Core: ["Cable Pallof Press", "Hanging Knee Raise", "Cable Woodchop", "Plank"],
    Mobility: ["Dynamic Hip Opener", "Thoracic Rotation", "Hamstring Sweep", "Shoulder Wall Slide"],
  },
};

function normalizedEquipment(profile: UserProfile) {
  return equipmentAliases[profile.equipment] ?? profile.equipment;
}

function hashProfile(profile: UserProfile) {
  return JSON.stringify(profile).split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function pick<T>(items: T[], index: number) {
  return items[((index % items.length) + items.length) % items.length];
}

function focusAreas(profile: UserProfile) {
  const selected = profile.focusAreas?.length ? profile.focusAreas : ["Full Body"];
  if (selected.includes("Full Body")) return ["Chest", "Back", "Legs", "Core"];
  return selected.filter((area) => area !== "Full Body");
}

function trainingDays(profile: UserProfile) {
  const requested = Number(profile.workoutDaysPerWeek ?? "4");
  return Math.min(6, Math.max(2, Number.isFinite(requested) ? requested : 4));
}

function restIndexes(count: number) {
  if (count <= 2) return new Set([1, 3, 4, 5, 6]);
  if (count === 3) return new Set([2, 4, 6]);
  if (count === 4) return new Set([2, 4, 6]);
  if (count === 5) return new Set([3, 6]);
  return new Set([6]);
}

function intensity(profile: UserProfile) {
  if (profile.level === "Elite") return "High";
  if (profile.level === "Advanced") return profile.sleepQuality === "Poor" ? "Moderate-High" : "High";
  if (profile.level === "Beginner") return "Low-Moderate";
  return "Moderate";
}

function setScheme(profile: UserProfile) {
  if (profile.level === "Beginner") return { sets: 3, reps: profile.goal === "Muscle Gain" ? "8-12" : "10-14", rest: "75-90s" };
  if (profile.level === "Elite") return { sets: 5, reps: profile.goal === "Muscle Gain" ? "6-10" : "8-12", rest: "60-75s" };
  if (profile.level === "Advanced") return { sets: 4, reps: profile.goal === "Muscle Gain" ? "6-12" : "8-12", rest: "60-90s" };
  return { sets: 3, reps: "8-12", rest: "60-90s" };
}

function caloriesBurned(profile: UserProfile) {
  const duration = Number(profile.sessionDuration ?? "45");
  const levelFactor = profile.level === "Elite" ? 8 : profile.level === "Advanced" ? 7 : profile.level === "Beginner" ? 5 : 6;
  const goalFactor = profile.goal === "Fat Loss" ? 1.2 : profile.goal === "Muscle Gain" ? 0.9 : 1;
  return Math.round(Number(profile.weight) * duration * levelFactor * goalFactor / 60);
}

function buildExercises(profile: UserProfile, dayIndex: number, areas: string[]) {
  const equipment = normalizedEquipment(profile) as keyof typeof pools;
  const exercisePools = pools[equipment] ?? pools["Full Gym"];
  const seed = hashProfile(profile) + dayIndex * 7;
  const scheme = setScheme(profile);
  const selectedAreas = [...areas];
  if (profile.goal === "Fat Loss" && dayIndex % 2 === 1) selectedAreas.push("Core");
  if (profile.workoutType === "Mobility") selectedAreas.push("Mobility");
  const uniqueAreas = [...new Set(selectedAreas)].slice(0, 4);

  const exercises = uniqueAreas.flatMap((area, areaIndex) => {
    const pool = exercisePools[area as keyof typeof exercisePools] ?? exercisePools.Core;
    return [pick(pool, seed + areaIndex + dayIndex)];
  });

  if (profile.goal === "Fat Loss") {
    exercises.push(profile.equipment === "No Equipment" ? "Brisk Walk Intervals" : "Zone 2 Cardio");
  } else if (profile.goal === "Muscle Gain") {
    exercises.push(pick(exercisePools.Arms, seed + 9));
  } else if (profile.goal === "Recomposition") {
    exercises.push(pick(exercisePools.Core, seed + 11));
  } else {
    exercises.push(pick(exercisePools.Mobility, seed + 13));
  }

  return [...new Set(exercises)].slice(0, 6).map((name, index) => ({
    name,
    sets: name.includes("Cardio") || name.includes("Walk") ? 1 : scheme.sets,
    reps: name.includes("Cardio") || name.includes("Walk") ? `${Math.max(15, Number(profile.sessionDuration ?? "45") - 15)} min` : scheme.reps,
    rest: name.includes("Cardio") || name.includes("Walk") ? "as needed" : scheme.rest,
    notes: index === 0
      ? `Primary ${uniqueAreas[0]?.toLowerCase() ?? "full body"} movement. Keep ${intensity(profile).toLowerCase()} effort.`
      : profile.goal === "Muscle Gain"
        ? "Track reps and add load when all sets are clean."
        : "Move with control and stop before form breaks.",
  }));
}

function goalCopy(profile: UserProfile) {
  if (profile.goal === "Fat Loss") return "Create a sustainable calorie-burning week with strength work, conditioning, and enough recovery to keep adherence high.";
  if (profile.goal === "Muscle Gain") return "Build muscle through progressive overload, focused volume, controlled tempo, and planned recovery.";
  if (profile.goal === "Recomposition") return "Balance hypertrophy work and conditioning to improve strength, muscle tone, and body composition together.";
  return "Improve strength, mobility, conditioning, and weekly consistency with a balanced training structure.";
}

export function fallbackWorkoutPlan(profile: UserProfile): WorkoutPlan {
  const targets = calculateTargets({
    ...profile,
    workoutDaysPerWeek: profile.workoutDaysPerWeek ?? "4",
  });
  const seed = hashProfile(profile);
  const areas = focusAreas(profile);
  const daysPerWeek = trainingDays(profile);
  const restDays = restIndexes(daysPerWeek);
  const duration = `${profile.sessionDuration ?? "45"} min`;
  const title = `${pick(titleVerbs, seed)} ${profile.goal} ${pick(areas, seed + 3)} Plan`;

  const weeklySchedule: DaySchedule[] = days.map((day, index) => {
    const isRest = restDays.has(index);
    if (isRest) {
      return {
        day,
        focus: profile.sleepQuality === "Poor" ? "Recovery + Sleep Reset" : "Mobility + Recovery",
        isRest: true,
        duration: "20-30 min",
        warmup: "Easy walk and gentle joint circles.",
        cooldown: "Light stretching and breathing.",
        intensity: "Low",
        coachNotes: "Use this day to reduce fatigue, hydrate, and prepare for the next training session.",
        exercises: [],
      };
    }
    const area = pick(areas, index + seed);
    return {
      day,
      focus: profile.goal === "Fat Loss" && index % 2 === 1 ? `${area} + Conditioning` : `${area} Focus`,
      isRest: false,
      duration,
      warmup: `8 minutes of easy movement, dynamic ${area.toLowerCase()} prep, and one lighter practice set.`,
      cooldown: "5 minutes easy breathing, gentle stretching, and hydration.",
      intensity: intensity(profile),
      coachNotes: `${profile.activityLevel ?? "Moderately Active"} lifestyle and ${profile.sleepQuality ?? "Good"} sleep quality considered. Keep effort challenging but recoverable.`,
      exercises: buildExercises(profile, index, [area, ...areas]),
    };
  });

  return {
    planName: title,
    overview: `${goalCopy(profile)} Built around ${daysPerWeek} weekly sessions, ${duration} workouts, ${normalizedEquipment(profile)}, and focus on ${areas.join(", ")}.`,
    goalSummary: goalCopy(profile),
    userProfileSummary: `${profile.age}y ${profile.gender}, ${profile.height}cm, ${profile.weight}kg, ${profile.level}, ${profile.activityLevel ?? "Moderately Active"} lifestyle, ${profile.sleepQuality ?? "Good"} sleep.`,
    estimatedCaloriesBurned: `${caloriesBurned(profile)} kcal per workout estimate`,
    weeklyTrainingTarget: `${daysPerWeek} sessions/week · ${duration} each · ${intensity(profile)} intensity`,
    weeklySchedule,
    warmup: "Every session starts with easy cardio or movement prep, dynamic mobility, and a lighter practice set before the first major exercise.",
    cooldown: "Finish with low-intensity breathing, gentle stretching for trained areas, and hydration.",
    trainingNotes: "Use proper form, stop 1-3 reps before failure on most sets, and progress with one extra rep, cleaner tempo, or slightly more load when all sets feel controlled.",
    nutritionTip: `Aim for ${targets.calorieTarget} kcal/day and ${targets.proteinTarget}g protein/day as a practical target for ${profile.goal.toLowerCase()}.`,
    weeklyGoal: `${daysPerWeek} completed sessions, no skipped warmups, and one measurable progression marker logged.`,
    recoveryRecommendations: profile.sleepQuality === "Poor"
      ? "Keep intensity conservative, add a short walk on rest days, and prioritize recovery before increasing volume."
      : "Use rest days for light mobility, walking, hydration, and soreness management.",
    sleepRecommendations: profile.sleepQuality === "Poor"
      ? "Target a consistent bedtime and reduce late caffeine before increasing workout intensity."
      : "Maintain 7-9 hours of sleep and keep bedtime consistent around harder training days.",
    dailyCalories: `${targets.calorieTarget} kcal/day`,
    proteinTarget: `${targets.proteinTarget}g/day`,
    hydrationGoal: `${Math.max(2.5, Math.round(Number(profile.weight) * 0.035 * 10) / 10)}L water/day`,
    progression: {
      week1to2: "Learn technique, complete all planned sessions, and record baseline reps, load, or duration.",
      week3to4: "Add 1-2 reps per set or 5-10% more time/load where form remains strong.",
      week5to8: "Increase training density or load gradually, deload if sleep/recovery drops, and reassess body metrics.",
    },
    safety: {
      formTips: "Keep neutral joints, brace before each rep, control tempo, and stop movements that cause sharp pain.",
      recoveryNotes: "Respect rest days, warm up before sessions, and consult a qualified professional if you have medical issues or injuries.",
    },
  };
}

function normalizePlan(plan: WorkoutPlan, profile: UserProfile): WorkoutPlan {
  const fallback = fallbackWorkoutPlan(profile);
  const byDay = new Map((plan.weeklySchedule ?? []).map((day) => [day.day, day]));
  const weeklySchedule = days.map((day, index) => {
    const candidate = byDay.get(day);
    if (!candidate || !Array.isArray(candidate.exercises)) return fallback.weeklySchedule[index];
    return {
      ...fallback.weeklySchedule[index],
      ...candidate,
      day,
      focus: String(candidate.focus || fallback.weeklySchedule[index].focus),
      isRest: Boolean(candidate.isRest),
      duration: candidate.duration || fallback.weeklySchedule[index].duration,
      warmup: candidate.warmup || fallback.weeklySchedule[index].warmup,
      cooldown: candidate.cooldown || fallback.weeklySchedule[index].cooldown,
      intensity: candidate.intensity || fallback.weeklySchedule[index].intensity,
      coachNotes: candidate.coachNotes || fallback.weeklySchedule[index].coachNotes,
      exercises: candidate.isRest ? [] : candidate.exercises.slice(0, 7).map((exercise) => ({
        name: String(exercise.name || "Technique Practice").slice(0, 90),
        sets: Math.min(6, Math.max(1, Number(exercise.sets) || 3)),
        reps: String(exercise.reps || "8-12").slice(0, 40),
        rest: String(exercise.rest || "60-90s").slice(0, 40),
        notes: String(exercise.notes || "Move with control.").slice(0, 180),
      })),
    };
  });

  const restCount = weeklySchedule.filter((day) => day.isRest).length;
  if (restCount < 1 || restCount > 5) return fallback;

  return {
    ...fallback,
    ...plan,
    weeklySchedule,
    planName: plan.planName || fallback.planName,
    overview: plan.overview || fallback.overview,
    warmup: plan.warmup || fallback.warmup,
    cooldown: plan.cooldown || fallback.cooldown,
    trainingNotes: plan.trainingNotes || fallback.trainingNotes,
    progression: plan.progression || fallback.progression,
    safety: plan.safety || fallback.safety,
  };
}

export async function generateWorkoutPlan(profile: UserProfile): Promise<WorkoutPlan> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return fallbackWorkoutPlan(profile);
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const prompt = `Generate a highly personalized 7-day fitness plan as strict JSON only.

User profile:
- Goal: ${profile.goal}
- Age/Gender: ${profile.age}/${profile.gender}
- Height/Weight: ${profile.height}cm/${profile.weight}kg
- Fitness level: ${profile.level}
- Workout days per week: ${profile.workoutDaysPerWeek ?? "4"}
- Session duration: ${profile.sessionDuration ?? "45"} minutes
- Activity level: ${profile.activityLevel ?? "Moderately Active"}
- Sleep quality: ${profile.sleepQuality ?? "Good"}
- Training preference: ${profile.workoutType}
- Equipment: ${normalizedEquipment(profile)}
- Focus areas: ${(profile.focusAreas ?? ["Full Body"]).join(", ")}

Return this JSON shape:
{
  "planName": "unique title, not generic",
  "overview": "detailed overview",
  "goalSummary": "goal summary",
  "userProfileSummary": "profile summary",
  "estimatedCaloriesBurned": "per workout estimate",
  "weeklyTrainingTarget": "target",
  "weeklySchedule": [
    {
      "day": "Monday",
      "focus": "focus area",
      "isRest": false,
      "duration": "45 min",
      "warmup": "specific warmup",
      "cooldown": "specific cooldown",
      "intensity": "Low/Moderate/High",
      "coachNotes": "personalized coaching",
      "exercises": [{ "name": "exercise", "sets": 3, "reps": "8-12", "rest": "60s", "notes": "cue" }]
    }
  ],
  "warmup": "global warmup",
  "cooldown": "global cooldown",
  "trainingNotes": "overall notes",
  "nutritionTip": "nutrition tip",
  "weeklyGoal": "weekly goal",
  "recoveryRecommendations": "recovery recommendations",
  "sleepRecommendations": "sleep recommendations",
  "dailyCalories": "daily target",
  "proteinTarget": "protein target",
  "hydrationGoal": "hydration goal",
  "progression": { "week1to2": "strategy", "week3to4": "strategy", "week5to8": "strategy" },
  "safety": { "formTips": "form tips", "recoveryNotes": "recovery notes" }
}

Rules: include all 7 days; use requested workout days; rest days have empty exercises; avoid duplicate workouts; match equipment, level, duration, age, weight, focus areas, and goal; do not include medical diagnosis or treatment advice.`;

  try {
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514",
      max_tokens: 4200,
      messages: [{ role: "user", content: prompt }],
    });
    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("");
    return normalizePlan(JSON.parse(text.replace(/```json|```/g, "").trim()) as WorkoutPlan, profile);
  } catch {
    return fallbackWorkoutPlan(profile);
  }
}
