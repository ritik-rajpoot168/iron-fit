import type { SavedPlan, UserProfile, WorkoutPlan } from "@/types";
import type { WorkoutPlanDocument } from "@/lib/models";

export function serializePlan(plan: WorkoutPlanDocument): SavedPlan {
  return {
    id: plan._id.toString(),
    name: plan.name,
    goal: plan.goal,
    level: plan.level,
    workoutType: plan.workoutType,
    equipment: plan.equipment,
    planData: plan.planData as WorkoutPlan,
    profileData: plan.profileData as UserProfile,
    progress: {
      completedDays: plan.progress?.completedDays ?? [],
      notes: plan.progress?.notes ?? "",
      lastUpdatedAt: plan.progress?.lastUpdatedAt?.toISOString(),
    },
    createdAt: plan.createdAt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };
}
