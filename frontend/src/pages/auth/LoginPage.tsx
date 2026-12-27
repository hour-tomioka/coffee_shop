import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
  const { staff, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  if (loading) return <p className="center">Loading...</p>;
  if (staff) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSending(true);

    try {
      await login(email, password);
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.message : null;
      setError(message ?? "Cannot connect to the server.");
      setSending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form
        className="card grid w-full max-w-sm animate-rise gap-3 shadow-xl shadow-coffee/10"
        onSubmit={handleSubmit}
      >
        <h1>Coffee Shop POS</h1>
        <p>Log in to continue</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          className="input"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          className="input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && (
          <p className="animate-shake text-danger" role="alert">
            {error}
          </p>
        )}

        <button className="btn mt-2" type="submit" disabled={sending}>
          {sending ? "Logging in..." : "Log in"}
        </button>
      </form>
    </main>
  );
}
