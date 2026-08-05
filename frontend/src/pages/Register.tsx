import { useState } from "react";
import { AxiosError } from "axios";
import { api } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleRegister = async () => {
    setError("");

    if (!email || !password) {
      return setError("All fields are required");
    }

    try {
      setLoading(true);

      await api.post("/auth/register", { email, password });

      toast.success("Account created! Please log in.");
      navigate("/login");
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 400) {
        setError("User already exists");
      } else {
        setError("Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading) handleRegister();
  };

  return (
    <div className="flex h-screen items-center justify-center bg-linear-to-br from-blue-700 to-blue-900 dark:from-slate-900 dark:to-slate-800">
      <div
        className="w-96 space-y-4 rounded-xl bg-white/10 p-6 shadow-lg backdrop-blur-md"
        onKeyDown={handleKeyDown}
      >
        <h1 className="text-center text-3xl font-semibold text-white">
          Register
        </h1>

        {error && (
          <p className="text-center text-sm text-red-400">{error}</p>
        )}

        <input
          className="w-full rounded-lg border border-white/20 bg-white/10 p-3 text-white placeholder-gray-300 outline-none focus:border-white"
          placeholder="Email"
          type="email"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full rounded-lg border border-white/20 bg-white/10 p-3 text-white placeholder-gray-300 outline-none focus:border-white"
          type="password"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          disabled={loading}
          className="w-full rounded-lg bg-white py-2 font-semibold text-blue-700 transition hover:bg-gray-200 disabled:opacity-50"
          onClick={handleRegister}
        >
          {loading ? "Creating..." : "Register"}
        </button>

        <p className="text-center text-sm text-gray-300">
          Already have an account?{" "}
          <Link to="/login" className="text-white underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
