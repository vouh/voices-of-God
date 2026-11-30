import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-8 font-display text-2xl font-semibold text-olive-deep">
        Voices of God
      </Link>
      <h1 className="font-display text-3xl font-semibold text-ink">Create your account</h1>
      <p className="mt-2 text-ink/70">
        Anyone can join. You&apos;ll stay signed in on this browser until you log out.
      </p>
      <div className="mt-8">
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
