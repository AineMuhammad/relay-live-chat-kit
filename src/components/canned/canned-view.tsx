"use client";

import { Pencil, Plus, Trash2, Zap } from "lucide-react";
import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-panel";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/client/api";
import type { CannedReplyDto } from "@/lib/client/types";

type Editing = { mode: "new" } | { mode: "edit"; reply: CannedReplyDto } | null;

export function CannedView() {
  const { data, error, isLoading, mutate } = useSWR<{ replies: CannedReplyDto[] }>("/api/canned");
  const [editing, setEditing] = useState<Editing>(null);
  const toast = useToast();

  async function remove(reply: CannedReplyDto) {
    try {
      await api(`/api/canned/${reply.id}`, { method: "DELETE" });
      await mutate();
      toast("success", "Canned reply deleted");
    } catch {
      toast("error", "Could not delete");
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Canned replies"
        description={
          <>
            Type <kbd className="rounded bg-subtle px-1 font-mono">/</kbd> in any reply box to insert one. Use{" "}
            <code className="font-mono text-ink-soft">{"{{visitor_name}}"}</code>, <code className="font-mono text-ink-soft">{"{{agent_name}}"}</code> and{" "}
            <code className="font-mono text-ink-soft">{"{{site_name}}"}</code> as placeholders.
          </>
        }
        action={
          editing?.mode !== "new" && (
            <Button onClick={() => setEditing({ mode: "new" })}>
              <Plus className="size-4" aria-hidden="true" />
              New reply
            </Button>
          )
        }
      />

      {editing?.mode === "new" && (
        <CannedForm
          onDone={async () => {
            setEditing(null);
            await mutate();
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {isLoading && !data ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <ErrorState title="Couldn't load canned replies" onRetry={() => mutate()} />
        </Card>
      ) : data?.replies.length === 0 && editing?.mode !== "new" ? (
        <Card>
          <EmptyState
            icon={Zap}
            title="No canned replies yet"
            description="Save answers you send often — shipping times, refund policy, opening hours."
            action={<Button onClick={() => setEditing({ mode: "new" })}>Create your first reply</Button>}
          />
        </Card>
      ) : (
        <ul className="grid gap-3" data-testid="canned-list">
          {data?.replies.map((reply) =>
            editing?.mode === "edit" && editing.reply.id === reply.id ? (
              <li key={reply.id}>
                <CannedForm
                  reply={reply}
                  onDone={async () => {
                    setEditing(null);
                    await mutate();
                  }}
                  onCancel={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={reply.id} className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <code className="rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-[12px] font-semibold text-brand-strong">/{reply.shortcut}</code>
                    <span className="text-[14px] font-semibold">{reply.title}</span>
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink-soft">{reply.body}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" aria-label={`Edit ${reply.title}`} onClick={() => setEditing({ mode: "edit", reply })}>
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <ConfirmButton size="icon" variant="ghost" aria-label={`Delete ${reply.title}`} confirmLabel="✓" onConfirm={() => remove(reply)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                  </ConfirmButton>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </PageContainer>
  );
}

function CannedForm({ reply, onDone, onCancel }: { reply?: CannedReplyDto; onDone: () => void; onCancel: () => void }) {
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const json = { shortcut: form.get("shortcut"), title: form.get("title"), body: form.get("body") };
    setPending(true);
    setErrors({});
    try {
      await api(reply ? `/api/canned/${reply.id}` : "/api/canned", { method: reply ? "PATCH" : "POST", json });
      toast("success", reply ? "Canned reply updated" : "Canned reply created");
      onDone();
    } catch (err) {
      setErrors(err instanceof ApiError ? err.fields : {});
      setPending(false);
    }
  }

  return (
    <Card className="mb-3">
      <CardHeader title={reply ? "Edit reply" : "New canned reply"} />
      <form onSubmit={onSubmit} className="grid gap-4 p-5">
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <Field label="Shortcut" error={errors.shortcut} hint="Lowercase, e.g. refund">
            {(p) => <Input {...p} name="shortcut" defaultValue={reply?.shortcut} required autoFocus className="font-mono" />}
          </Field>
          <Field label="Title" error={errors.title}>
            {(p) => <Input {...p} name="title" defaultValue={reply?.title} required />}
          </Field>
        </div>
        <Field label="Reply text" error={errors.body}>
          {(p) => <Textarea {...p} name="body" defaultValue={reply?.body} required />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {reply ? "Save" : "Create reply"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
