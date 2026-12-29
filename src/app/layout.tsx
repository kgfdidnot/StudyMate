import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "StudyMate AI — Your Personal Study Companion",
  description:
    "Organise your subjects, track tasks and deadlines, write notes, and chat with an AI tutor that knows your study material.",
};

// Runs before first paint so the saved accent theme never flashes
const accentInitScript = `(function(){try{var a=localStorage.getItem("studymate-accent");var v=["emerald","slate","blue","teal","violet"];document.documentElement.setAttribute("data-accent",v.indexOf(a)!==-1?a:"emerald");}catch(e){document.documentElement.setAttribute("data-accent","emerald");}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-accent="emerald"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: accentInitScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            toastOptions={{
              style: {
                background: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
