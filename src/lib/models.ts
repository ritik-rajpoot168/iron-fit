import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    emailVerified: Date,
    image: String,
    password: String,
    role: { type: String, enum: ["user", "admin"], default: "user", index: true },
    fitnessProfile: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const WorkoutPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    goal: { type: String, required: true, index: true },
    level: { type: String, required: true, index: true },
    workoutType: { type: String, required: true, index: true },
    equipment: { type: String, required: true, index: true },
    planData: { type: Schema.Types.Mixed, required: true },
    profileData: { type: Schema.Types.Mixed, required: true },
    progress: {
      completedDays: { type: [String], default: [] },
      notes: { type: String, default: "", maxlength: 2000 },
      lastUpdatedAt: Date,
    },
  },
  { timestamps: true }
);

const ProgressRecordSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    date: { type: String, required: true, index: true },
    weight: { type: String, required: true },
    bmi: { type: Number, required: true },
    measurements: {
      chest: String,
      waist: String,
      hips: String,
      arms: String,
      thighs: String,
    },
    completedWorkouts: { type: Number, default: 0, min: 0, max: 14 },
    notes: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

WorkoutPlanSchema.index({ userId: 1, createdAt: -1 });
WorkoutPlanSchema.index({ userId: 1, name: "text", goal: "text", workoutType: "text" });
ProgressRecordSchema.index({ userId: 1, date: -1 });

export type UserDocument = InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId };
export type WorkoutPlanDocument = InferSchemaType<typeof WorkoutPlanSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
export type ProgressRecordDocument = InferSchemaType<typeof ProgressRecordSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const UserModel =
  (mongoose.models.User as Model<UserDocument> | undefined) ??
  mongoose.model<UserDocument>("User", UserSchema);

export const WorkoutPlanModel =
  (mongoose.models.WorkoutPlan as Model<WorkoutPlanDocument> | undefined) ??
  mongoose.model<WorkoutPlanDocument>("WorkoutPlan", WorkoutPlanSchema);

export const ProgressRecordModel =
  (mongoose.models.ProgressRecord as Model<ProgressRecordDocument> | undefined) ??
  mongoose.model<ProgressRecordDocument>("ProgressRecord", ProgressRecordSchema);
