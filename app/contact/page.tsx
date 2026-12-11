"use client";
import { useState } from "react";

export default function Contact() {
  const [sent, setSent] = useState(false);

  return (
    <main className="max-w-xl mx-auto px-6 py-16">
      <h1 className="text-3xl font-bold mb-2">Contact Me</h1>
      <p className="text-slate-400 mb-8">Have a project in mind? Send a quick message below.</p>
      {sent ? (
        <div className="p-6 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300">
          Thanks for reaching out! Your message has been received.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="space-y-4"
        >
          <input
            type="text"
            placeholder="Your Name"
            required
            className="w-full px-4 py-3 rounded-lg bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="email"
            placeholder="Your Email"
            required
            className="w-full px-4 py-3 rounded-lg bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-blue-500"
          />
          <textarea
            placeholder="Your Message"
            rows={4}
            required
            className="w-full px-4 py-3 rounded-lg bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium transition"
          >
            Send Message
          </button>
        </form>
      )}
    </main>
  );
}
