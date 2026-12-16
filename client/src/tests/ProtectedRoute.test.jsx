import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { ProtectedRoute } from "../components/ProtectedRoute";
import * as AuthContextModule from "../context/AuthContext";

describe("ProtectedRoute RBAC & Auth Flows", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("redirects unauthenticated user to /login", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: null,
      loading: false
    });

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Login Screen")).toBeInTheDocument();
  });

  test("blocks student from accessing admin route and redirects to /dashboard", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "u1", name: "Riya", role: "student" },
      loading: false
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/dashboard" element={<div>Student Dashboard</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <div>Admin Console</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Student Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("Admin Console")).not.toBeInTheDocument();
  });

  test("renders protected instructor studio when role matches", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "i1", name: "Aarav", role: "instructor" },
      loading: false
    });

    render(
      <MemoryRouter initialEntries={["/instructor"]}>
        <Routes>
          <Route
            path="/instructor"
            element={
              <ProtectedRoute allowedRoles={["instructor", "admin"]}>
                <div>Instructor Studio View</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Instructor Studio View")).toBeInTheDocument();
  });
});
