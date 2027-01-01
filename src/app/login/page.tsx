import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/current-user";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Login", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm">
        <h1 className="text-lg font-semibold text-text">Hotel Siddhi Vinayak</h1>
        <p className="mb-6 mt-1 text-sm text-muted">Hotel dashboard</p>
        <LoginForm />
      </div>
    </main>
  );
}
