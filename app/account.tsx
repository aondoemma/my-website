"use client";

import { useState } from "react";
import { supabase } from "./supabase";

export default function DeleteAccount() {
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setStep("busy");
    setError(null);
    const { error: err } = await supabase.rpc("delete_my_account");
    if (err) {
      setError("Could not delete your account. Please try again.");
      setStep("confirm");
      return;
    }
    try {
      localStorage.removeItem("inkwell-chats-v1");
    } catch {
      // storage blocked; nothing to clear
    }
    await supabase.auth.signOut({ scope: "local" });
  }

  if (step === "idle") {
    return (
      <button
        className="newchat"
        style={{ color: "var(--danger)" }}
        onClick={() => setStep("confirm")}
      >
        Delete account
      </button>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.4 }}>
        This permanently deletes your account and the chats saved on this device. It can&rsquo;t be
        undone.
      </p>
      {error && (
        <p role="alert" style={{ margin: 0, fontSize: "0.9rem", color: "var(--danger)" }}>
          {error}
        </p>
      )}
      <button
        className="newchat"
        style={{ color: "var(--danger)" }}
        onClick={remove}
        disabled={step === "busy"}
      >
        {step === "busy" ? "Deleting..." : "Yes, delete everything"}
      </button>
      <button
        className="newchat"
        onClick={() => {
          setStep("idle");
          setError(null);
        }}
        disabled={step === "busy"}
      >
        Cancel
      </button>
    </div>
  );
}