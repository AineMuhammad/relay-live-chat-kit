"use client";

import { Globe, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useMe } from "@/components/shell/agent-context";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-panel";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/client/api";
import type { SiteDto } from "@/lib/client/types";
import { parseOriginLines } from "./origin-lines";

export function SitesView() {
  const me = useMe();
  const { data, error, isLoading, mutate } = useSWR<{ sites: SiteDto[] }>("/api/sites");
  const [creating, setCreating] = useState(false);
  const isAdmin = me.role === "admin";

  return (
    <PageContainer>
      <PageHeader
        title="Sites"
        description="Each site gets its own key, appearance and list of allowed origins. The widget only loads on pages served from those origins."
        action={
          isAdmin && !creating && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              New site
            </Button>
          )
        }
      />
      {creating && <NewSiteForm onCancel={() => setCreating(false)} />}
      {isLoading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <ErrorState title="Couldn't load sites" onRetry={() => mutate()} />
        </Card>
      ) : data?.sites.length === 0 ? (
        <Card>
          <EmptyState
            icon={Globe}
            title="No sites yet"
            description={isAdmin ? "Create a site to get an embed snippet for your website." : "Ask an admin to add your first site."}
          />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {data?.sites.map((site) => (
            <li key={site.id}>
              <Link
                href={`/sites/${site.id}`}
                className="group block rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-pop)]"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl text-[15px] font-bold text-white" style={{ background: site.color }} aria-hidden="true">
                    {site.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold group-hover:text-brand">{site.name}</p>
                    <code className="font-mono text-[12px] text-muted">{site.publicKey}</code>
                  </div>
                </div>
                <p className="mt-4 line-clamp-2 text-[13px] text-ink-soft">“{site.greeting}”</p>
                <p className="mt-4 flex items-center gap-1.5 text-[12px] text-muted">
                  <Globe className="size-3.5" aria-hidden="true" />
                  {site.allowedOrigins.length === 0
                    ? "No allowed origins — widget disabled"
                    : `${site.allowedOrigins.length} allowed origin${site.allowedOrigins.length === 1 ? "" : "s"}`}
                  <span className="ml-auto capitalize">{site.position.replace("-", " ")}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}

function NewSiteForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const { mutate } = useSWRConfig();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setErrors({});
    try {
      const { site } = await api<{ site: SiteDto }>("/api/sites", {
        method: "POST",
        json: { name: form.get("name"), allowedOrigins: parseOriginLines(String(form.get("origins") ?? "")) },
      });
      await mutate("/api/sites");
      toast("success", "Site created");
      router.push(`/sites/${site.id}`);
    } catch (err) {
      setErrors(err instanceof ApiError ? err.fields : {});
      toast("error", err instanceof ApiError ? err.message : "Could not create site");
      setPending(false);
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader title="New site" description="You can change the colors and greeting next." />
      <form onSubmit={onSubmit} className="grid gap-4 p-5">
        <Field label="Site name" error={errors.name}>
          {(p) => <Input {...p} name="name" required placeholder="Acme Store" autoFocus />}
        </Field>
        <Field label="Allowed origins" error={errors.allowedOrigins} hint="One per line, e.g. https://acme.com or https://*.acme.com">
          {(p) => <Textarea {...p} name="origins" placeholder={"https://acme.com\nhttps://*.acme.com"} className="font-mono text-[13px]" />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            Create site
          </Button>
        </div>
      </form>
    </Card>
  );
}
