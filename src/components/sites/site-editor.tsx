"use client";

import { ArrowLeft, KeyRound, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import useSWR from "swr";
import { useMe } from "@/components/shell/agent-context";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { CopyButton } from "@/components/ui/copy-button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PageContainer } from "@/components/ui/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state-panel";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/client/api";
import type { SiteDto } from "@/lib/client/types";
import { cn } from "@/lib/cn";
import { contrastRatio, isHexColor } from "@/shared/color";
import { parseOriginLines } from "./origin-lines";
import { WidgetPreview } from "./widget-preview";

const PRESETS = ["#1F5E4B", "#A8471F", "#2E4A8B", "#7A2E6B", "#14201B", "#0F6E7A", "#B4235A", "#5A4FCF"];

type Draft = { name: string; color: string; position: "bottom-right" | "bottom-left"; greeting: string; origins: string };

const noopSubscribe = () => () => undefined;

const toDraft = (site: SiteDto): Draft => ({
  name: site.name,
  color: site.color,
  position: site.position,
  greeting: site.greeting,
  origins: site.allowedOrigins.join("\n"),
});

export function SiteEditor() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading, mutate } = useSWR<{ sites: SiteDto[] }>("/api/sites");
  const site = data?.sites.find((s) => s.id === id);

  if (isLoading && !data) return <LoadingState label="Loading site…" className="h-dvh" />;
  if (error) return <ErrorState className="h-dvh" title="Couldn't load this site" onRetry={() => mutate()} />;
  if (!site) {
    return (
      <EmptyState
        className="h-dvh"
        title="Site not found"
        description="It may have been deleted."
        action={
          <Link href="/sites" className="font-semibold text-brand underline">
            Back to sites
          </Link>
        }
      />
    );
  }
  return <SiteForm key={site.id + site.publicKey} site={site} onSaved={() => mutate()} />;
}

function SiteForm({ site, onSaved }: { site: SiteDto; onSaved: () => void }) {
  const me = useMe();
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => toDraft(site));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
  const readOnly = me.role !== "admin";
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(site));
  const validColor = isHexColor(draft.color);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const snippet = `<script src="${origin}/widget.js" data-site-key="${site.publicKey}" async></script>`;

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api(`/api/sites/${site.id}`, {
        method: "PATCH",
        json: { name: draft.name, color: draft.color, position: draft.position, greeting: draft.greeting, allowedOrigins: parseOriginLines(draft.origins) },
      });
      toast("success", "Site saved");
      onSaved();
    } catch (err) {
      setErrors(err instanceof ApiError ? err.fields : {});
      toast("error", err instanceof ApiError ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function rotate() {
    try {
      await api(`/api/sites/${site.id}/rotate-key`, { method: "POST" });
      toast("success", "New key generated — update your snippet");
      onSaved();
    } catch {
      toast("error", "Could not rotate the key");
    }
  }

  async function remove() {
    try {
      await api(`/api/sites/${site.id}`, { method: "DELETE" });
      toast("success", "Site deleted");
      router.push("/sites");
    } catch {
      toast("error", "Could not delete the site");
    }
  }

  return (
    <PageContainer>
      <Link href="/sites" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All sites
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold tracking-tight">{site.name}</h1>
        {readOnly && <p className="rounded-full bg-subtle px-3 py-1 text-[12px] font-medium text-muted">Only admins can edit sites</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={save} className="grid gap-6">
          <fieldset disabled={readOnly} className="grid gap-6">
            <Card>
              <CardHeader title="Appearance" description="How the widget looks to your visitors." />
              <div className="grid gap-5 p-5">
                <Field label="Site name" error={errors.name}>
                  {(p) => <Input {...p} value={draft.name} onChange={(e) => set("name", e.target.value)} />}
                </Field>
                <div className="grid gap-2">
                  <span className="text-[13px] font-semibold text-ink-soft" id="color-label">
                    Brand color
                  </span>
                  <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-labelledby="color-label">
                    {PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        role="radio"
                        aria-checked={draft.color.toUpperCase() === preset}
                        aria-label={preset}
                        onClick={() => set("color", preset)}
                        className={cn(
                          "size-8 rounded-full ring-offset-2 ring-offset-surface transition",
                          draft.color.toUpperCase() === preset ? "ring-2 ring-ink" : "hover:scale-110",
                        )}
                        style={{ background: preset }}
                      />
                    ))}
                    <label className="ml-1 flex items-center gap-2">
                      <span className="sr-only">Custom color</span>
                      <input
                        type="color"
                        value={validColor ? draft.color : "#000000"}
                        onChange={(e) => set("color", e.target.value.toUpperCase())}
                        className="size-8 cursor-pointer rounded-full border border-line bg-surface p-0.5"
                      />
                    </label>
                    <Input
                      aria-label="Hex color"
                      value={draft.color}
                      onChange={(e) => set("color", e.target.value)}
                      className="h-8 w-28 font-mono text-[13px]"
                      aria-invalid={!validColor || Boolean(errors.color)}
                    />
                  </div>
                  {(errors.color || !validColor) && <p className="text-[12.5px] font-medium text-danger">{errors.color ?? "Use a 6-digit hex color like #1F5E4B"}</p>}
                  {validColor && contrastRatio(draft.color, "#FFFFFF") < 3 && contrastRatio(draft.color, "#14201B") < 4.5 && (
                    <p className="text-[12.5px] text-on-accent">This color has low contrast with both light and dark text.</p>
                  )}
                </div>
                <div className="grid gap-2">
                  <span className="text-[13px] font-semibold text-ink-soft" id="position-label">
                    Position
                  </span>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="position-label">
                    {(["bottom-left", "bottom-right"] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        role="radio"
                        aria-checked={draft.position === pos}
                        onClick={() => set("position", pos)}
                        className={cn(
                          "flex h-11 items-center gap-2 rounded-[10px] border px-2.5 text-[13px] font-semibold whitespace-nowrap transition sm:px-3",
                          draft.position === pos ? "border-brand bg-brand-soft/60 text-brand-strong" : "border-line hover:border-line-strong",
                        )}
                      >
                        <span className={cn("flex h-5 w-7 rounded border border-current/40 p-0.5", pos === "bottom-left" ? "items-end justify-start" : "items-end justify-end")}>
                          <span className="size-1.5 rounded-full bg-current" />
                        </span>
                        {pos === "bottom-left" ? "Bottom left" : "Bottom right"}
                      </button>
                    ))}
                  </div>
                </div>
                <Field label="Greeting" error={errors.greeting} hint="Shown at the top of every new chat.">
                  {(p) => <Textarea {...p} value={draft.greeting} maxLength={280} onChange={(e) => set("greeting", e.target.value)} className="min-h-20" />}
                </Field>
              </div>
            </Card>

            <Card>
              <CardHeader title="Allowed origins" description="The widget API refuses requests from any other origin." />
              <div className="p-5">
                <Field
                  label="Origins"
                  error={errors.allowedOrigins}
                  hint={
                    <>
                      One per line. Use <code className="font-mono">https://*.example.com</code> for subdomains. Scheme and port must match exactly.
                    </>
                  }
                >
                  {(p) => (
                    <Textarea
                      {...p}
                      value={draft.origins}
                      onChange={(e) => set("origins", e.target.value)}
                      placeholder={"https://example.com\nhttps://*.example.com"}
                      className="min-h-28 font-mono text-[13px]"
                    />
                  )}
                </Field>
              </div>
            </Card>
          </fieldset>

          {!readOnly && (
            <div className="sticky bottom-[76px] z-10 flex items-center justify-end gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-[var(--shadow-pop)] backdrop-blur md:bottom-4">
              <p className="mr-auto hidden pl-2 text-[13px] text-muted sm:block">{dirty ? "You have unsaved changes" : "All changes saved"}</p>
              <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setDraft(toDraft(site))}>
                Discard
              </Button>
              <Button type="submit" loading={saving} disabled={!dirty || !validColor}>
                Save changes
              </Button>
            </div>
          )}
        </form>

        <div className="grid content-start gap-6">
          <WidgetPreview name={draft.name} color={validColor ? draft.color : site.color} position={draft.position} greeting={draft.greeting} />
          <Card>
            <CardHeader title="Install" description="Paste before the closing </body> tag." />
            <div className="grid gap-3 p-5">
              <pre className="overflow-x-auto rounded-xl bg-sidebar p-3.5 font-mono text-[12px] leading-relaxed text-[#D9E6DF]" data-testid="embed-snippet">
                {snippet}
              </pre>
              <div className="flex items-center justify-between gap-2">
                <code className="truncate font-mono text-[12px] text-muted">{site.publicKey}</code>
                <CopyButton value={snippet} label="Copy snippet" />
              </div>
            </div>
          </Card>
          {!readOnly && (
            <Card>
              <CardHeader title="Danger zone" />
              <div className="grid gap-3 p-5">
                <ConfirmButton onConfirm={rotate} size="sm" confirmLabel="Old snippets will stop working — confirm">
                  <KeyRound className="size-4" aria-hidden="true" />
                  Rotate site key
                </ConfirmButton>
                <ConfirmButton onConfirm={remove} size="sm" confirmLabel="Deletes all conversations — confirm">
                  <Trash2 className="size-4" aria-hidden="true" />
                  Delete site
                </ConfirmButton>
              </div>
            </Card>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
