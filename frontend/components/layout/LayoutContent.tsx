"use client";

import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export function LayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === "/login";

  if (isAuthPage) {
    return <main className="flex min-h-screen bg-background p-6 text-text">{children}</main>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background text-text">
      <Sidebar />
      <div className="flex h-screen flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
