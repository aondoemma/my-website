"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "./supabase";

const wrap = { minHeight: "100dvh", display: "grid", placeItems: "center", padding: 20 } as const;
const card = { width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 12 } as const;
const input = {
  font: "inherit",
  fontSize: 16,
  padding: "14px 16px",
  borderRadius: 14,
  border: "1px solid var(--line)",
  background: "var(--surface)",
  color: "var(--ink)",
} as const;
const button = {
  font: "inherit",
  fontWeight: 600,
  padding: 14,
  borderRadius: 14,
  border: 0,
  background: "var(--brand)",
  color: "var(--on-brand)",
} as const;
const linkBtn = {
  background: "none",
  border: 0,
  color: "var(--link)",
  font: "inherit",
  padding: 8,
} as const;

export default function Gate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState(data.session ? "in" : "out"));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState(session ? "in" : "out")
    );
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setMessage({ text: error.message, bad: true });
      else if (!data.session)
        setMessage({
          text: "Check your email and tap the confirmation link, then sign in.",
          bad: false,
        });
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage({ text: error.message, bad: true });
    }
    setBusy(false);
  }

  if (state === "loading") return null;
  if (state === "in") return <>{children}</>;

  return (
    <div style={wrap}>
      <form style={card} onSubmit={submit}>
        <h1 style={{ fontSize: "2rem", letterSpacing: "-0.03em", margin: "0 0 8px" }}>
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </h1>
        <input
          style={input}
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          style={input}
          type="password"
          placeholder="Password (8+ characters)"
          aria-label="Password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {message && (
          <p
            role="alert"
            style={{ margin: 0, color: message.bad ? "var(--danger)" : "var(--ink)" }}
          >
            {message.text}
          </p>
        )}
        <button style={button} type="submit" disabled={busy}>
          {busy ? "Please wait..." : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
        <button
          style={linkBtn}
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setMessage(null);
          }}
        >
          {mode === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
        </button>
<p
          style={{
            margin: 0,
            textAlign: "center",
            fontSize: "0.85rem",
            color: "var(--muted)",
          }}
        >
          By continuing you agree to our{" "}
          <a href="/terms" style={{ color: "var(--link)" }}>
            Terms
          </a>{" "}
          and{" "}
          <a href="/privacy" style={{ color: "var(--link)" }}>
            Privacy Policy
          </a>
          .
        </p>
      </form>
    </div>
  );
}