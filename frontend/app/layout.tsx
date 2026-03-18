import type { Metadata } from "next";
import "./../tailwind.css";
import { ReactNode } from "react";
import { AppProviders } from "./providers";
import { LayoutContent } from "@components/layout/LayoutContent";
import { ToastContainer } from "@components/ui/Toast";
import { AuthGate } from "./AuthGate";

export const metadata: Metadata = {
  title: "Daily Tracker Pro",
  description: "AI powered Daily Work Tracker",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-text">
        <AppProviders>
          <AuthGate>
            <LayoutContent>{children}</LayoutContent>
          </AuthGate>
          <ToastContainer />
        </AppProviders>
      </body>
    </html>
  );
}
