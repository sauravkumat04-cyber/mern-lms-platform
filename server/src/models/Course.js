import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    order: {
      type: Number,
      required: true,
      min: 1
    },
    type: {
      type: String,
      enum: ["video", "pdf", "article", "link"],
      required: true
    },
    contentUrl: {
      type: String,
      default: "",
      trim: true
    },
    cloudinaryPublicId: {
      type: String,
      default: ""
    },
    markdownNotes: {
      type: String,
      default: ""
    },
    durationMinutes: {
      type: Number,
      default: 10,
      min: 0
    }
  },
  { _id: true }
);

const moduleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    description: {
      type: String,
      default: "",
      maxlength: 500
    },
    order: {
      type: Number,
      required: true,
      min: 1
    },
    lessons: {
      type: [lessonSchema],
      default: []
    }
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    difficulty: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
      index: true
    },
    thumbnailUrl: {
      type: String,
      default: ""
    },
    thumbnailPublicId: {
      type: String,
      default: ""
    },
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ["draft", "pending_review", "published", "archived"],
      default: "draft",
      index: true
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true
    },
    enrollmentCount: {
      type: Number,
      default: 0,
      min: 0
    },
    modules: {
      type: [moduleSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

courseSchema.index({ title: "text", description: "text", category: "text" });
courseSchema.index({ status: 1, isArchived: 1, category: 1, difficulty: 1 });

export const Course = mongoose.model("Course", courseSchema);
