import { useState } from "react";
import { AxiosError } from "axios";
import { api, setAuthToken } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";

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

      setAuthToken(res.data.access_token);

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

  return (
    <div className="h-screen flex items-center justify-center bg-linear-to-br from-blue-700 to-blue-900">
      <div className="w-96 p-6 bg-white/10 backdrop-blur-md rounded-xl shadow-lg space-y-4">
        <h1 className="text-3xl text-white text-center font-semibold">
          TaskFlow
        </h1>

        {error && (
          <p className="text-red-400 text-sm text-center">{error}</p>
        )}

        <input
          className="w-full p-3 rounded-lg bg-white/10 text-white placeholder-gray-300 outline-none border border-white/20 focus:border-white"
          placeholder="Email"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full p-3 rounded-lg bg-white/10 text-white placeholder-gray-300 outline-none border border-white/20 focus:border-white"
          type="password"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          disabled={loading}
          className="w-full bg-white text-blue-700 py-2 rounded-lg font-semibold hover:bg-gray-200 transition disabled:opacity-50"
          onClick={handleLogin}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="text-sm text-center text-gray-300">
          Don’t have an account?{" "}
          <Link to="/register" className="text-white underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
