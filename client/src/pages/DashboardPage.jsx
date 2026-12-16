import { useEffect, useState } from "react";
import { Award, BookOpen, CheckCircle, Play } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { api } from "../services/api";

export function DashboardPage() {
  const [data, setData] = useState({ enrollments: [], recentQuizAttempts: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get("/enrollments/my");
        if (active) setData(res.data.data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card-surface h-28 animate-pulse" />
        ))}
      </div>
    );
  }

  const enrollments = data.enrollments || [];
  const avgProgress = enrollments.length
    ? Math.round(
        enrollments.reduce((s, e) => s + (e.progressPercent || 0), 0) /
          enrollments.length
      )
    : 0;
  const certCount = enrollments.filter((e) => e.certificate).length;

  const chartData = enrollments.map((e) => ({
    name: e.courseId.title.slice(0, 18),
    progress: e.progressPercent
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Learning Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Enrolled Courses</span>
            <BookOpen className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-2 text-3xl font-bold">{enrollments.length}</p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Average Progress</span>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-bold">{avgProgress}%</p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Earned Certificates</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-bold">{certCount}</p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="card-surface p-6">
          <h2 className="text-base font-semibold mb-4">Course Completion Overview</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis domain={[0, 100]} fontSize={12} />
                <Tooltip />
                <Bar dataKey="progress" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-bold">Active Courses</h2>
        {enrollments.length === 0 ? (
          <div className="card-surface p-8 text-center">
            <p className="text-slate-500">You haven&apos;t enrolled in any courses yet.</p>
            <Link
              to="/courses"
              className="mt-3 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {enrollments.map((enr) => (
              <div key={enr._id} className="card-surface p-5 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg">{enr.courseId.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {enr.courseId.category} · {enr.courseId.difficulty}
                  </p>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span>Progress</span>
                      <span>{enr.progressPercent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-2 rounded-full bg-brand-600 transition-all"
                        style={{ width: `${enr.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <Link
                    to={`/learn/${enr.courseId._id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Continue Learning
                  </Link>
                  {enr.certificate && (
                    <Link
                      to={`/verify/${enr.certificate.certificateId}`}
                      className="text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      Verified Certificate
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
