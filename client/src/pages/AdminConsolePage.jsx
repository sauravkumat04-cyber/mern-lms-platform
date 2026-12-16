import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, ShieldCheck } from "lucide-react";
import { api } from "../services/api";

export function AdminConsolePage() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);

  const loadAll = useCallback(async () => {
    try {
      const [ovRes, usersRes, coursesRes] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/users"),
        api.get("/admin/courses")
      ]);
      setOverview(ovRes.data.data);
      setUsers(usersRes.data.data.items);
      setCourses(coursesRes.data.data.items);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load admin console");
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function toggleApproval(user) {
    try {
      await api.patch(`/admin/users/${user._id}`, {
        instructorApproved: !user.instructorApproved
      });
      toast.success("Updated instructor approval");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    }
  }

  async function publishCourse(courseId, status) {
    try {
      await api.patch(`/admin/courses/${courseId}`, { status });
      toast.success(`Course status updated to ${status}`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-brand-600" />
        Admin Governance Console
      </h1>

      {overview && (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Users", overview.totalUsers],
            ["Pending Instructors", overview.pendingInstructors],
            ["Courses", overview.totalCourses],
            ["Pending Review", overview.pendingCourses],
            ["Enrollments", overview.totalEnrollments],
            ["Certificates", overview.totalCertificates]
          ].map(([label, val]) => (
            <div key={label} className="card-surface p-4">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold">{val}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card-surface p-6">
        <h2 className="text-lg font-bold mb-3">User & Instructor Approvals</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Role</th>
                <th className="py-2">Instructor Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-2 font-medium">{u.name}</td>
                  <td className="py-2 text-slate-500">{u.email}</td>
                  <td className="py-2 capitalize">{u.role}</td>
                  <td className="py-2">
                    {u.instructorApproved ? "Approved" : "Pending"}
                  </td>
                  <td className="py-2">
                    {u.role === "instructor" && (
                      <button
                        type="button"
                        onClick={() => toggleApproval(u)}
                        className="inline-flex items-center gap-1 rounded bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        {u.instructorApproved ? "Revoke" : "Approve"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="text-lg font-bold mb-3">Course Moderation</h2>
        <div className="space-y-2">
          {courses.map((c) => (
            <div
              key={c._id}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800"
            >
              <div>
                <p className="font-semibold">{c.title}</p>
                <p className="text-xs text-slate-500">
                  By {c.instructorId?.name} · Status: {c.status}
                </p>
              </div>
              <div className="flex gap-2">
                {c.status !== "published" && (
                  <button
                    type="button"
                    onClick={() => publishCourse(c._id, "published")}
                    className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Publish
                  </button>
                )}
                {c.status !== "archived" && (
                  <button
                    type="button"
                    onClick={() => publishCourse(c._id, "archived")}
                    className="rounded border px-3 py-1 text-xs"
                  >
                    Archive
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
