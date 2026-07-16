import { useNavigate } from "react-router-dom";
import { useState } from "react";
import Input from "../common/Input";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem("isAuthenticated", "true");
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        navigate("/dashboard");
      } else {
        setError(data.error || "Wrong username or password");
        setPassword("");
      }
    } catch (err) {
      console.error("Login request failed:", err);
      setError("Server unreachable. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 flex justify-center items-center bg-gray-100">
      <div className="bg-gray-50 p-8 rounded-xl border w-80">
        <h2 className="text-xl font-bold mb-6 text-center text-blue-900">
          PNTC Login
        </h2>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <Input
            label="Username"
            type="text"
            placeholder="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError("");
            }}
          />
          <Input
            label="Password"
            type="password"
            placeholder="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 py-2 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded font-medium disabled:bg-blue-400 cursor-pointer"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
