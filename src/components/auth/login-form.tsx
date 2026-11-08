"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { api, ApiError } from "@/lib/client/api";

export function LoginForm({ showDemoHint }: { showDemoHint: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    setFields({});
    try {
      await api("/api/auth/login", { method: "POST", json: { email: form.get("email"), password: form.get("password") } });
      const next = params.get("next");
      // Only same-site paths: "//host" and "/\host" would be treated as other origins.
      router.replace(next && /^\/(?![/\\])/.test(next) ? next : "/inbox");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in. Try again.");
      if (err instanceof ApiError) setFields(err.fields);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-4" noValidate>
      {error && (
        <p role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
      <Field label="Email" error={fields.email}>
        {(p) => <Input {...p} name="email" type="email" autoComplete="email" required placeholder="you@company.com" />}
      </Field>
      <Field label="Password" error={fields.password}>
        {(p) => <Input {...p} name="password" type="password" autoComplete="current-password" required />}
      </Field>
      <Button type="submit" loading={pending} className="mt-2 w-full justify-center">
        Sign in
      </Button>
      {showDemoHint && (
        <p className="mt-2 rounded-xl border border-dashed border-line-strong bg-surface px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
          Demo workspace: <strong className="text-ink-soft">maya@demo.dev</strong> (admin) or <strong className="text-ink-soft">leo@demo.dev</strong>, password{" "}
          <strong className="text-ink-soft">demo-password</strong>
        </p>
      )}
    </form>
  );
}
