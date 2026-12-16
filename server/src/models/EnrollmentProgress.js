import mongoose from "mongoose";

const enrollmentProgressSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },
    completedLessonIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: []
    },
    progressPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    lastAccessedLessonId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Idempotent enrollment per student & course
enrollmentProgressSchema.index({ studentId: 1, courseId: 1 }, { unique: true });
enrollmentProgressSchema.index({ courseId: 1, progressPercent: -1 });

export const EnrollmentProgress = mongoose.model(
  "EnrollmentProgress",
  enrollmentProgressSchema
);
