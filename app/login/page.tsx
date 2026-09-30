"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed.");
        return;
      }

      switch (data.user.role) {
        case "subject_teacher":
          router.push("/teacher/dashboard");
          break;

        case "class_teacher":
          router.push("/class-teacher/dashboard");
          break;

        case "principal":
          router.push("/principal/dashboard");
          break;

        case "super_admin":
          router.push("/admin");
          break;

        default:
          setError("Your account role is not configured.");
      }
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <div className="container">
        <div style={{ maxWidth: 460, margin: "24px auto" }}>
          <div className="card">
            <div className="eyebrow">Staff portal</div>

            <h1 style={{ fontSize: 42 }}>Welcome back.</h1>

            <p className="muted">
              Sign in with your authorized school account to continue.
            </p>

            <form
              className="form"
              style={{ marginTop: 24 }}
              onSubmit={handleSubmit}
            >
              <div>
                <label htmlFor="email">Staff ID or email</label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="e.g. teacher@school.com"
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label htmlFor="password">Password</label>

                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>

              {error && (
                <p
                  role="alert"
                  style={{
                    color: "#b42318",
                    marginTop: 8,
                  }}
                >
                  {error}
                </p>
              )}

              <button
                className="button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p
              className="muted"
              style={{ fontSize: 13, marginTop: 18 }}
            >
              Authorized school staff only.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}