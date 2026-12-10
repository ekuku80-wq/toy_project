"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import {
  addDays,
  routineRows,
  weekDates,
  weekRangeLabel,
  weekStart,
  weekSummary,
  type CellState,
} from "@/lib/records";
import { WEEKDAY_LABELS, type Routine } from "@/lib/routines";
import type { Task } from "@/lib/today";
import { cn } from "@/lib/utils";

const CELL: Record<CellState, string> = {
  done: "bg-mint",
  missed: "border border-dashed border-muted-foreground/60 bg-card",
  planned: "bg-muted",
  none: "",
};
const CELL_LABEL: Record<CellState, string> = {
  done: "완료",
  missed: "안 함",
  planned: "예정",
  none: "해당 없음",
};

function weekTitle(offset: number): string {
  if (offset === 0) return "이번 주 기록";
  if (offset === -1) return "지난주 기록";
  if (offset === 1) return "다음 주 기록";
  return offset < 0 ? `${-offset}주 전 기록` : `${offset}주 뒤 기록`;
}

export function WeekView({ tasks, routines, today }: { tasks: Task[]; routines: Routine[]; today: string }) {
  const current = weekStart(today);
  const [start, setStart] = useState(current);
  const offset = Math.round((Date.parse(start) - Date.parse(current)) / (7 * 86_400_000));
  const dates = weekDates(start);
  const summary = weekSummary(tasks, start, today);
  const previous = weekSummary(tasks, addDays(start, -7), today);
  const rows = routineRows(routines, tasks, start, today);

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-4">
      <header className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">{weekRangeLabel(start)}</p>
          <h1 className="font-heading text-2xl font-semibold">{weekTitle(offset)}</h1>
        </div>
        <div className="flex gap-1.5">
          <Button type="button" variant="outline" size="icon" aria-label="지난주" onClick={() => setStart(addDays(start, -7))}>
            ‹
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="다음 주"
            disabled={offset >= 1}
            onClick={() => setStart(addDays(start, 7))}
          >
            ›
          </Button>
        </div>
      </header>

      <Card size="sm" className="px-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex flex-col">
            <strong className="text-2xl tabular-nums">{summary.percent === null ? "–" : `${summary.percent}%`}</strong>
            <span className="text-sm text-muted-foreground">{offset === 0 ? "이번 주" : "이 주"} 완료율</span>
          </p>
          <Badge variant="secondary" className="px-2.5 py-1 text-xs tracking-normal">
            {offset === 0 ? "지난주" : "그 전 주"} {previous.percent === null ? "기록 없음" : `${previous.percent}%`}
          </Badge>
        </div>
        <Progress
          value={summary.percent ?? 0}
          aria-label="주간 완료율"
          className="[&_[data-slot=progress-indicator]]:bg-chart-2 [&_[data-slot=progress-track]]:h-2"
        />
        <p className="text-xs text-muted-foreground">
          {summary.planned > 0
            ? `${offset === 0 ? "오늘까지 " : ""}${summary.planned}개 중 ${summary.done}개 완료`
            : "아직 기록이 없어요"}
        </p>
      </Card>

      <Card size="sm" className="px-4">
        <h2 className="text-sm font-semibold">루틴 체크표</h2>
        {rows.length === 0 ? (
          <Empty className="border border-dashed p-6">
            <EmptyHeader>
              <EmptyTitle>이 주에는 루틴 기록이 없어요</EmptyTitle>
              <EmptyDescription>루틴 탭에서 반복할 공부를 등록하면 여기에 쌓여요.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <div
              role="group"
              aria-label="루틴 체크표"
              className="grid grid-cols-[minmax(4.5rem,1.7fr)_repeat(7,minmax(0,1fr))] items-stretch gap-1"
            >
              <div />
              {WEEKDAY_LABELS.map((label, i) => (
                <div
                  key={label}
                  className={cn(
                    "border-b-2 border-transparent pb-1 text-center text-xs text-muted-foreground",
                    dates[i] === today && "border-primary font-bold text-foreground",
                  )}
                >
                  {label}
                </div>
              ))}
              {rows.map((row) => (
                <div key={row.routineId} className="contents">
                  <div className="flex min-h-8 items-center text-xs leading-tight break-words">{row.title}</div>
                  {row.cells.map((state, i) => (
                    <div
                      key={i}
                      role="img"
                      aria-label={`${row.title} ${WEEKDAY_LABELS[i]}요일 ${CELL_LABEL[state]}`}
                      className={cn("min-h-8", CELL[state])}
                    />
                  ))}
                </div>
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {(["done", "missed", "planned"] as const).map((state) => (
                <li key={state} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={cn("inline-block size-4", CELL[state])} />
                  {CELL_LABEL[state]}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card size="sm" className="px-4">
        <h2 className="text-sm font-semibold">과목별 완료</h2>
        {summary.bySubject.length === 0 ? (
          <p className="text-sm text-muted-foreground">이 주에는 할 일이 없어요</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {summary.bySubject.map((s) => (
              <li key={s.subject} className="flex justify-between bg-muted px-3 py-2 text-sm">
                <span>{s.subject}</span>
                <strong className="tabular-nums">
                  {s.done}/{s.planned}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
