"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "오늘", icon: "☀️" },
  { href: "/routines", label: "루틴", icon: "🔁" },
  { href: "/records", label: "기록", icon: "📅" },
  { href: "/stickers", label: "스티커", icon: "🌼" },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        "mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-background",
        // 기록 화면(data-wide)만 768px 이상에서 달력과 그날 상세를 나란히 놓도록 넓힌다.
        "md:has-[[data-wide]]:max-w-[960px]",
      )}
    >
      <main className="flex flex-1 flex-col px-4 pt-6 pb-8">{children}</main>
      <nav
        aria-label="주요 메뉴"
        className="sticky bottom-0 grid grid-cols-4 border-t bg-card"
      >
        {TABS.map((tab) => {
          // 하루 돌아보기(/review)는 오늘 탭에서 들어가는 화면이라 오늘 탭을 선택 상태로 둔다.
          const current =
            tab.href === "/" ? pathname === "/" || pathname === "/review" : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                current ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <span aria-hidden="true" className="text-lg leading-none">
                {tab.icon}
              </span>
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
