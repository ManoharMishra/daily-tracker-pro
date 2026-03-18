import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tracker", label: "Daily Tracker" },
  { href: "/chat", label: "AI Chat" },
  { href: "/manager", label: "Manager" },
  { href: "/analytics", label: "Analytics" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-sidebar text-text">
      <div className="px-4 py-4 text-lg font-semibold">Daily Tracker Pro</div>
      <nav className="flex-1 space-y-1 px-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={clsx(
              "block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-100 dark:hover:bg-slate-800",
              pathname?.startsWith(link.href) ? "bg-primary/10 text-text" : "text-muted"
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
