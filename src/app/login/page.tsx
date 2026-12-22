import { uk } from "@/i18n/uk";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-[32px] font-bold leading-tight">{uk.appName}</h1>
        <p className="text-muted">{uk.login.tagline}</p>
      </div>
      <div className="rounded-card border border-line bg-surface p-5">
        <LoginForm />
      </div>
    </main>
  );
}
