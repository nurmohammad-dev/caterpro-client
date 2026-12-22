"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { getDashboardPath, getUserRole } from "@/lib/format";
import type { TUserRole } from "@/types";

type RoleGuardProps = {
  allowedRoles: TUserRole[];
  children: ReactNode;
};

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const role = getUserRole(session?.user);
  const isAllowed = Boolean(session?.user) && allowedRoles.includes(role);

  useEffect(() => {
    if (!isPending && session?.user && !allowedRoles.includes(role)) {
      router.replace(getDashboardPath(role));
    }
  }, [isPending, session, role, allowedRoles, router]);

  if (isPending || !isAllowed) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking permissions...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}