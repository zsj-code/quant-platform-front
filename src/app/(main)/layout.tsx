import AppShell from "@/components/layout/AppShell";
import { Suspense } from "react";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense>
      <AppShell title="市场工作台">{children}</AppShell>
    </Suspense>
  );
}

