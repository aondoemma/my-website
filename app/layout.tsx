import "./globals.css";
import Link from "next/link";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-white">
        <nav className="flex items-center justify-between px-6 py-4 border-b border-slate-800 max-w-4xl mx-auto">
          <Link href="/" className="font-bold text-lg text-blue-400">
            MyBrand
          </Link>
          <div className="flex gap-6 text-sm text-slate-300">
            <Link href="/" className="hover:text-white">Home</Link>
            <Link href="/about" className="hover:text-white">About</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
