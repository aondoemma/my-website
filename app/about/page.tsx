export default function About() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <h1 className="text-3xl font-bold mb-4">About Me</h1>
      <p className="text-slate-400 leading-relaxed mb-6">
        Hi! I built this website from scratch on my Android phone using Next.js and Tailwind CSS.
      </p>
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800">
        <h2 className="font-semibold text-lg mb-2">What I Do</h2>
        <p className="text-slate-400 text-sm">
          Web development, mobile-first design, and building fast modern apps.
        </p>
      </div>
    </main>
  );
}
