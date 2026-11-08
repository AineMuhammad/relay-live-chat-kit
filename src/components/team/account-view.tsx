"use client";

import { LogOut } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSWRConfig } from "swr";
import { useMe } from "@/components/shell/agent-context";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/client/api";

export function AccountView() {
  const me = useMe();
  const toast = useToast();
  const { mutate } = useSWRConfig();
  const [name, setName] = useState(me.name);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function update(json: { name?: string; emailNotifications?: boolean }, message: string) {
    try {
      await api("/api/agents/me", { method: "PATCH", json });
      await mutate("/api/auth/me");
      toast("success", message);
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err.fields.name : undefined);
      toast("error", err instanceof ApiError ? err.message : "Could not save");
      return false;
    }
  }

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(undefined);
    await update({ name }, "Profile saved");
    setSaving(false);
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    // Full reload on purpose: drops the SWR cache and the realtime connection of the old session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  return (
    <PageContainer>
      <PageHeader title="Account" description={`Signed in as ${me.email}`} />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Profile" description="Visitors see your name next to your replies." />
          <form onSubmit={saveName} className="flex flex-wrap items-end gap-3 p-5">
            <Field label="Display name" error={error} className="min-w-56 flex-1">
              {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Button type="submit" loading={saving} disabled={name.trim() === me.name || !name.trim()}>
              Save
            </Button>
          </form>
        </Card>
        <Card>
          <CardHeader title="Notifications" />
          <div className="flex items-center justify-between gap-4 p-5">
            <div>
              <p className="text-[14px] font-semibold">Email me when I&apos;m offline</p>
              <p className="mt-0.5 text-[13px] text-muted">
                Sent when a visitor writes in and you don&apos;t have the dashboard open. At most one email per conversation every 10 minutes.
              </p>
            </div>
            <Switch
              label="Email notifications"
              checked={me.emailNotifications}
              onChange={(value) => update({ emailNotifications: value }, value ? "Email alerts on" : "Email alerts off")}
            />
          </div>
        </Card>
        <div>
          <Button variant="secondary" onClick={signOut}>
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
