import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-16">
      <section className="text-center mb-20">
        <span className="px-3 py-1 text-sm bg-blue-500/20 text-blue-400 rounded-full">
          Available for Work
        </span>
        <h1 className="text-4xl font-bold mt-4 mb-4">
          Building Fast Modern Websites
        </h1>
        <p className="text-slate-400 max-w-lg mx-auto mb-8">
          Welcome to my digital portfolio. Explore my recent projects or get in touch to collaborate.
        </p>
        <div className="flex justify-center gap-4">
          <Link
            href="/contact"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium transition"
          >
            Hire Me
          </Link>
          <Link
            href="/about"
            className="px-6 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg font-medium transition"
          >
            Learn More
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-6">Featured Projects</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="p-6 rounded-xl bg-slate-900 border border-slate-800">
            <h3 className="font-semibold text-lg mb-2">Mobile Web App</h3>
            <p className="text-slate-400 text-sm">
              A responsive full-stack web application built with Next.js and Tailwind CSS.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-slate-900 border border-slate-800">
            <h3 className="font-semibold text-lg mb-2">Portfolio Platform</h3>
            <p className="text-slate-400 text-sm">
              Fast static site generation with instant client-side page navigation.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
