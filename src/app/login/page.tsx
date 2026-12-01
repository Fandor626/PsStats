import { uk } from "@/i18n/uk";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-[28px] font-bold">{uk.appName}</h1>
      <LoginForm />
    </main>
  );
}
