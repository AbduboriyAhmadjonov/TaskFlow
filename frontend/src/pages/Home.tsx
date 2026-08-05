import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const CheckIcon = () => (
  <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const features = [
  "Kanban board with drag-and-drop",
  "Task priorities and due dates",
  "Secure JWT authentication",
  "Real-time status updates",
  "Dark mode support",
  "Responsive design",
];

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) navigate("/dashboard", { replace: true });
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-blue-700 via-blue-800 to-blue-900 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 sm:px-10">
        <span className="text-xl font-bold tracking-tight text-white">
          TaskFlow
        </span>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-white/80 transition hover:text-white"
          >
            Log in
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-gray-100"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mx-auto max-w-2xl">
          <div className="mb-6 inline-block rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-sky-200 backdrop-blur-sm">
            Organize your work effortlessly
          </div>

          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Manage tasks with{" "}
            <span className="bg-linear-to-r from-sky-300 to-emerald-300 bg-clip-text text-transparent">
              clarity and speed
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-blue-100/70 sm:text-lg">
            TaskFlow is a simple, beautiful Kanban board that helps you track what needs to be done, what's in progress, and what's complete.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/register"
              className="w-full rounded-xl bg-white px-8 py-3 text-sm font-bold text-blue-700 shadow-lg transition hover:bg-gray-100 hover:shadow-xl sm:w-auto"
            >
              Create free account
            </Link>
            <Link
              to="/login"
              className="w-full rounded-xl border border-white/20 bg-white/10 px-8 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 sm:w-auto"
            >
              Log in
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="mx-auto mt-16 grid max-w-md grid-cols-1 gap-3 text-left sm:grid-cols-2 sm:max-w-lg">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-2.5 rounded-lg bg-white/5 px-4 py-2.5 backdrop-blur-sm">
              <CheckIcon />
              <span className="text-sm text-white/80">{feature}</span>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-white/30">
        Built with React, NestJS, and MongoDB
      </footer>
    </div>
  );
}
