"use client";

import { UserPlus, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useMe } from "@/components/shell/agent-context";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Input, Select } from "@/components/ui/field";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-panel";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/client/api";
import type { PublicAgent } from "@/lib/client/types";

export function TeamView() {
  const me = useMe();
  const toast = useToast();
  const { data, error, isLoading, mutate } = useSWR<{ agents: PublicAgent[] }>("/api/agents", { refreshInterval: 30_000 });
  const [adding, setAdding] = useState(false);
  const isAdmin = me.role === "admin";

  async function remove(agent: PublicAgent) {
    try {
      await api(`/api/agents/${agent.id}`, { method: "DELETE" });
      await mutate();
      toast("success", `${agent.name} removed`);
    } catch (err) {
      toast("error", err instanceof ApiError ? err.message : "Could not remove");
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Team"
        description="Agents who can answer chats. Offline agents get an email when a visitor writes in."
        action={
          isAdmin &&
          !adding && (
            <Button onClick={() => setAdding(true)}>
              <UserPlus className="size-4" aria-hidden="true" />
              Add teammate
            </Button>
          )
        }
      />
      {adding && (
        <AddAgentForm
          onDone={async () => {
            setAdding(false);
            await mutate();
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      <Card>
        {isLoading && !data ? (
          <div className="grid gap-3 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="Couldn't load your team" onRetry={() => mutate()} />
        ) : data?.agents.length === 0 ? (
          <EmptyState icon={Users} title="No teammates yet" />
        ) : (
          <ul className="divide-y divide-line">
            {data?.agents.map((agent) => (
              <li key={agent.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <Avatar name={agent.name} online={agent.online} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[14px] font-semibold">
                    {agent.name}
                    {agent.id === me.id && <span className="text-[12px] font-medium text-muted">(you)</span>}
                  </p>
                  <p className="truncate text-[12.5px] text-muted">{agent.email}</p>
                </div>
                <Badge tone={agent.online ? "brand" : "neutral"}>{agent.online ? "Online" : "Offline"}</Badge>
                <Badge tone={agent.role === "admin" ? "accent" : "neutral"}>{agent.role === "admin" ? "Admin" : "Agent"}</Badge>
                {isAdmin && agent.id !== me.id && (
                  <ConfirmButton size="sm" onConfirm={() => remove(agent)} confirmLabel="Confirm remove">
                    Remove
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </PageContainer>
  );
}

function AddAgentForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setErrors({});
    try {
      await api("/api/agents", { method: "POST", json: Object.fromEntries(form) });
      toast("success", "Teammate added — share their password with them securely");
      onDone();
    } catch (err) {
      setErrors(err instanceof ApiError ? err.fields : {});
      setPending(false);
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader title="Add a teammate" description="They can sign in right away with this email and password." />
      <form onSubmit={onSubmit} className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} name="name" required autoFocus />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} name="email" type="email" required />}
        </Field>
        <Field label="Temporary password" error={errors.password} hint="At least 8 characters">
          {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" required />}
        </Field>
        <Field label="Role" error={errors.role}>
          {(p) => (
            <Select {...p} name="role" defaultValue="agent">
              <option value="agent">Agent — answers chats</option>
              <option value="admin">Admin — also manages sites and team</option>
            </Select>
          )}
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            Add teammate
          </Button>
        </div>
      </form>
    </Card>
  );
}
