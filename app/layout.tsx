import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Binary Search Practice | AI Learning Companion",
  description: "Practice tracing Binary Search with a Socratic tutor.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="site-header-inner">
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
                <span /><span /><span />
              </span>
              AI Learning Companion
            </Link>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
