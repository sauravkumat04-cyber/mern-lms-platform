import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 2 && arr.length <= 6,
        message: "Quiz question must have between 2 and 6 options"
      }
    },
    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0
    },
    explanation: {
      type: String,
      default: "",
      maxlength: 1000
    }
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    passingScore: {
      type: Number,
      default: 70,
      min: 1,
      max: 100
    },
    questions: {
      type: [questionSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

quizSchema.index({ courseId: 1, moduleId: 1 }, { unique: true });

export const Quiz = mongoose.model("Quiz", quizSchema);
