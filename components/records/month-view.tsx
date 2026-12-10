"use client";

import { useState } from "react";

import { DayDetail } from "@/components/records/day-detail";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dayTier, monthCells, type Tier } from "@/lib/records";
import { WEEKDAY_LABELS } from "@/lib/routines";
import type { Reflection } from "@/lib/reflections";
import { stickerDates, type Sticker } from "@/lib/stickers";
import type { Task } from "@/lib/today";
import { cn } from "@/lib/utils";

const TIER: Record<Tier, string> = {
  0: "bg-card",
  1: "bg-[color-mix(in_srgb,var(--color-mint)_45%,white)]",
  2: "bg-mint",
  3: "bg-[color-mix(in_srgb,var(--color-mint)_86%,var(--color-foreground))]",
};

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function MonthView({
  tasks,
  reflections,
  stickers,
  today,
}: {
  tasks: Task[];
  reflections: Reflection[];
  stickers: Sticker[];
  today: string;
}) {
  const praisedDates = stickerDates(stickers);
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string | null>(today);
  const [y, m] = month.split("-").map(Number);

  function go(by: number) {
    const next = shiftMonth(month, by);
    setMonth(next);
    setSelected(next === currentMonth ? today : null);
  }

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-4 md:max-w-none">
      <header className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">
            {y}년 {m}월
          </p>
          <h1 className="font-heading text-2xl font-semibold">
            {month === currentMonth ? "이번 달 기록" : `${m}월 기록`}
          </h1>
        </div>
        <div className="flex gap-1.5">
          <Button type="button" variant="outline" size="icon" aria-label="이전 달" onClick={() => go(-1)}>
            ‹
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="다음 달"
            disabled={month >= shiftMonth(currentMonth, 1)}
            onClick={() => go(1)}
          >
            ›
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[1.15fr_1fr] md:items-start md:gap-5">
        <Card size="sm" className="px-4">
          <div role="group" aria-label={`${y}년 ${m}월 달력`} className="grid grid-cols-7 gap-1">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="pb-1 text-center text-xs text-muted-foreground">
                {label}
              </div>
            ))}
            {monthCells(month).map((date, i) => {
              if (date === null) return <div key={`blank-${i}`} />;
              const day = tasks.filter((t) => t.date === date);
              const done = day.filter((t) => t.done).length;
              const praised = praisedDates.has(date);
              return (
                <button
                  key={date}
                  type="button"
                  aria-label={`${m}월 ${Number(date.slice(8))}일${day.length ? ` ${day.length}개 중 ${done}개 완료` : ""}${praised ? " 칭찬 스티커 받음" : ""}`}
                  aria-pressed={date === selected}
                  onClick={() => setSelected(date)}
                  className={cn(
                    "relative flex aspect-square items-start justify-start border p-1.5 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    TIER[dayTier(done, day.length)],
                    date > today && "text-muted-foreground",
                    date === today && "border-2 border-primary",
                    date === selected && "outline-2 outline-offset-1 outline-foreground",
                  )}
                >
                  {Number(date.slice(8))}
                  {praised ? (
                    <span aria-hidden="true" className="absolute top-0.5 right-0.5 text-xs leading-none">
                      🌼
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {(
              [
                [0, "할 일 없음·완료 없음"],
                [1, "~50%"],
                [2, "~80%"],
                [3, "80% 이상"],
              ] as const
            ).map(([tier, label]) => (
              <li key={tier} className="flex items-center gap-1.5">
                <span aria-hidden="true" className={cn("inline-block size-4 border", TIER[tier])} />
                {label}
              </li>
            ))}
          </ul>
        </Card>

        <DayDetail date={selected} tasks={tasks} reflections={reflections} />
      </div>
    </div>
  );
}
