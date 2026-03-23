import { useState } from "react";
import { api } from "../api/axios";
import { Link, useNavigate } from "react-router-dom";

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

      navigate("/");
    } catch (err: any) {
      if (err.response?.status === 400) {
        setError("User already exists");
      } else {
        setError("Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-linear-to-br from-blue-700 to-blue-900">
      <div className="w-96 p-6 bg-white/10 backdrop-blur-md rounded-xl shadow-lg space-y-4">
        <h1 className="text-3xl text-white text-center font-semibold">
          Register
        </h1>

        {error && (
          <p className="text-red-400 text-sm text-center">{error}</p>
        )}

        <input
          className="w-full p-3 rounded-lg bg-white/10 text-white placeholder-gray-300 outline-none border border-white/20"
          placeholder="Email"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full p-3 rounded-lg bg-white/10 text-white placeholder-gray-300 outline-none border border-white/20"
          type="password"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          disabled={loading}
          className="w-full bg-white text-blue-700 py-2 rounded-lg font-semibold hover:bg-gray-200 transition disabled:opacity-50"
          onClick={handleRegister}
        >
          {loading ? "Creating..." : "Register"}
        </button>

        <p className="text-sm text-center text-gray-300">
          Already have an account?{" "}
          <Link to="/" className="text-white underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}