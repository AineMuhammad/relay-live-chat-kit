import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/state-panel";

export default function NotFound() {
  return (
    <EmptyState
      className="min-h-dvh"
      icon={Compass}
      title="Page not found"
      description="The page you're looking for doesn't exist or has moved."
      action={
        <Link href="/inbox" className="font-semibold text-brand underline underline-offset-2">
          Go to inbox
        </Link>
      }
    />
  );
}
