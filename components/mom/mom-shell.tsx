"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/mom", label: "칭찬하기", icon: "💌" },
  { href: "/", label: "아이 화면", icon: "📘" },
] as const;

/** 엄마 화면의 아래 탭. PIN을 통과한 뒤에만 보인다. */
export function MomShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="flex flex-1 flex-col px-4 pt-6 pb-8">{children}</main>
      <nav aria-label="엄마 화면 메뉴" className="sticky bottom-0 grid grid-cols-2 border-t bg-card">
        {TABS.map((tab) => {
          const current = tab.href === "/mom";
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
    </>
  );
}
