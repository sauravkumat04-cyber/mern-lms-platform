import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BarChart3, Plus, Trash2, Upload } from "lucide-react";
import { api } from "../services/api";

export function InstructorStudioPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [newCourse, setNewCourse] = useState({
    title: "",
    description: "",
    category: "Web Development",
    difficulty: "beginner",
    status: "published"
  });
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [lessonForm, setLessonForm] = useState({
    moduleId: "",
    title: "",
    type: "article",
    contentUrl: "",
    markdownNotes: ""
  });

  const loadCourses = useCallback(async () => {
    try {
      const res = await api.get("/courses/instructor/my");
      setCourses(res.data.data.courses);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load instructor courses");
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  async function handleCreateCourse(e) {
    e.preventDefault();
    try {
      const res = await api.post("/courses", newCourse);
      toast.success("Course created!");
      setNewCourse({
        title: "",
        description: "",
        category: "Web Development",
        difficulty: "beginner",
        status: "published"
      });
      setSelectedCourse(res.data.data.course);
      loadCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create course");
    }
  }

  async function handleAddModule(e) {
    e.preventDefault();
    if (!selectedCourse || !newModuleTitle.trim()) return;
    try {
      const res = await api.post(`/courses/${selectedCourse._id}/modules`, {
        title: newModuleTitle
      });
      setSelectedCourse(res.data.data.course);
      setNewModuleTitle("");
      toast.success("Module added");
      loadCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add module");
    }
  }

  async function handleAddLesson(e) {
    e.preventDefault();
    if (!selectedCourse || !lessonForm.moduleId) return;
    try {
      const res = await api.post(
        `/courses/${selectedCourse._id}/modules/${lessonForm.moduleId}/lessons`,
        {
          title: lessonForm.title,
          type: lessonForm.type,
          contentUrl: lessonForm.contentUrl,
          markdownNotes: lessonForm.markdownNotes
        }
      );
      setSelectedCourse(res.data.data.course);
      setLessonForm((prev) => ({
        ...prev,
        title: "",
        contentUrl: "",
        markdownNotes: ""
      }));
      toast.success("Lesson added & enrolled progress synchronized");
      loadCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add lesson");
    }
  }

  async function handlePdfUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await api.post("/courses/uploads/pdf", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setLessonForm((prev) => ({
        ...prev,
        type: "pdf",
        contentUrl: res.data.data.url
      }));
      toast.success("PDF uploaded to Cloudinary!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    }
  }

  async function handleLoadAnalytics(courseId) {
    try {
      const res = await api.get(`/courses/${courseId}/analytics`);
      setAnalytics(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load analytics");
    }
  }

  async function handleDeleteOrArchive(courseId) {
    try {
      const res = await api.delete(`/courses/${courseId}`);
      toast.success(`Course ${res.data.data.action}`);
      if (selectedCourse?._id === courseId) setSelectedCourse(null);
      loadCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Instructor Studio</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Course */}
        <form onSubmit={handleCreateCourse} className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Plus className="h-5 w-5 text-brand-600" />
            Create New Course
          </h2>
          <input
            type="text"
            required
            placeholder="Course Title"
            value={newCourse.title}
            onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
          />
          <textarea
            required
            rows={3}
            placeholder="Course Description (min 10 chars)"
            value={newCourse.description}
            onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Category"
              value={newCourse.category}
              onChange={(e) => setNewCourse({ ...newCourse, category: e.target.value })}
              className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
            <select
              value={newCourse.difficulty}
              onChange={(e) => setNewCourse({ ...newCourse, difficulty: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select
              value={newCourse.status}
              onChange={(e) => setNewCourse({ ...newCourse, status: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="draft">Draft</option>
              <option value="pending_review">Submit Review</option>
              <option value="published">Published</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Create Course
          </button>
        </form>

        {/* My Courses List */}
        <div className="card-surface p-6 space-y-3">
          <h2 className="text-lg font-bold">My Courses ({courses.length})</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {courses.map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-sm">{c.title}</p>
                  <p className="text-xs text-slate-500 capitalize">
                    {c.status} · {c.enrollmentCount} students
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourse(c);
                      setLessonForm((prev) => ({
                        ...prev,
                        moduleId: c.modules?.[0]?._id || ""
                      }));
                    }}
                    className="rounded bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadAnalytics(c._id)}
                    className="rounded border px-2 py-1 text-xs"
                    title="Analytics"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOrArchive(c._id)}
                    className="rounded border border-rose-300 px-2 py-1 text-xs text-rose-600"
                    title="Archive or Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Course Curriculum Editor */}
      {selectedCourse && (
        <div className="card-surface p-6 space-y-6">
          <h2 className="text-lg font-bold">Editing: {selectedCourse.title}</h2>

          <form onSubmit={handleAddModule} className="flex gap-2">
            <input
              type="text"
              placeholder="New Module Title"
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Add Module
            </button>
          </form>

          {selectedCourse.modules?.length > 0 && (
            <form onSubmit={handleAddLesson} className="grid gap-3 md:grid-cols-2 border-t pt-5 dark:border-slate-800">
              <select
                value={lessonForm.moduleId}
                onChange={(e) =>
                  setLessonForm({ ...lessonForm, moduleId: e.target.value })
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {selectedCourse.modules.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                placeholder="Lesson Title"
                value={lessonForm.title}
                onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />

              <select
                value={lessonForm.type}
                onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="article">Article / Markdown Notes</option>
                <option value="pdf">PDF Study Material</option>
                <option value="video">Video URL</option>
                <option value="link">External Resource Link</option>
              </select>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Material URL or Cloudinary PDF link"
                  value={lessonForm.contentUrl}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, contentUrl: e.target.value })
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Upload className="h-3.5 w-3.5" />
                  PDF
                  <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
                </label>
              </div>

              <textarea
                rows={2}
                placeholder="Markdown notes..."
                value={lessonForm.markdownNotes}
                onChange={(e) =>
                  setLessonForm({ ...lessonForm, markdownNotes: e.target.value })
                }
                className="md:col-span-2 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />

              <button
                type="submit"
                className="md:col-span-2 rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white"
              >
                Add Lesson
              </button>
            </form>
          )}
        </div>
      )}

      {/* Instructor Student Analytics */}
      {analytics && (
        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">
              Analytics: {analytics.courseTitle}
            </h2>
            <span className="text-sm text-slate-500">
              {analytics.totalStudents} enrolled · Avg {analytics.avgCompletion}%
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2">Student</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Progress</th>
                  <th className="py-2">Avg Quiz Score</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-slate-800">
                {analytics.students.map((s) => (
                  <tr key={s.studentId}>
                    <td className="py-2 font-medium">{s.name}</td>
                    <td className="py-2 text-slate-500">{s.email}</td>
                    <td className="py-2">{s.progressPercent}%</td>
                    <td className="py-2">
                      {s.avgQuizScore !== null ? `${s.avgQuizScore}%` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
