import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { EnvValidationBanner } from "@/components/shell/EnvValidationBanner";
import { FooterBar } from "@/components/shell/FooterBar";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { getSession } from "@/server/auth/current-user";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const hindi = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-hindi" });

export const metadata: Metadata = {
  title: "Hotel Siddhi Vinayak dashboard",
  description: "Private dashboard of Hotel Siddhi Vinayak, Jodhpur.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Menu and system details are shown only after login.
  const session = await getSession();
  return (
    <html lang="hi" className={`${inter.variable} ${hindi.variable}`}>
      <body className="min-h-screen bg-bg font-sans text-text antialiased">
        {session ? (
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <Topbar />
              <EnvValidationBanner />
              <main className="flex-1 overflow-x-hidden p-4 md:p-6">{children}</main>
              <FooterBar />
            </div>
          </div>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
