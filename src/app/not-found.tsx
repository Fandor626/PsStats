import Link from "next/link";
import { uk } from "@/i18n/uk";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-sm flex-col items-start gap-4 p-6 pt-16">
      <h1 className="text-[28px] font-bold">{uk.errors.notFound}</h1>
      <Link href="/" className="btn btn-primary">{uk.errors.home}</Link>
    </main>
  );
}
