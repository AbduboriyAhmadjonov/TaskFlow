import { useState } from "react";
import { AxiosError } from "axios";
import { api, setAuthTokens } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async () => {
    setError("");

    if (!email || !password) {
      return setError("Email and password are required");
    }

    try {
      setLoading(true);

      const res = await api.post("/auth/login", { email, password });

      setAuthTokens(res.data.access_token, res.data.refresh_token);
      localStorage.setItem("userEmail", res.data.user.email);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (loginError: unknown) {
      if (loginError instanceof AxiosError && loginError.response?.status === 401) {
        setError("Invalid email or password");
      } else {
        setError("Something went wrong. Try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading) handleLogin();
  };

  return (
    <div className="flex h-screen items-center justify-center bg-linear-to-br from-blue-700 to-blue-900 dark:from-slate-900 dark:to-slate-800">
      <div
        className="w-96 space-y-4 rounded-xl bg-white/10 p-6 shadow-lg backdrop-blur-md"
        onKeyDown={handleKeyDown}
      >
        <h1 className="text-center text-3xl font-semibold text-white">
          TaskFlow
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
          onClick={handleLogin}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="text-center text-sm text-gray-300">
          Don't have an account?{" "}
          <Link to="/register" className="text-white underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
