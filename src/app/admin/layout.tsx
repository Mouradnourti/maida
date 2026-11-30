import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";
import { BlockSkeleton } from "@/components/skeletons";

async function Guard({ children }: { children: React.ReactNode }) {
  await requireStaff(["admin"], "/admin");
  return <>{children}</>;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen bg-cream">
      <AdminNav />
      <div className="min-w-0 flex-1 px-4 pb-16 pt-20 sm:px-8 lg:pt-8">
        <Suspense fallback={<BlockSkeleton rows={4} />}>
          <Guard>{children}</Guard>
        </Suspense>
      </div>
    </div>
  );
}
