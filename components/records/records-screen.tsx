"use client";

import { useState, useSyncExternalStore } from "react";

import { MonthView } from "@/components/records/month-view";
import { WeekView } from "@/components/records/week-view";
import { useSeoulToday } from "@/components/today/use-seoul-today";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useRoutines } from "@/lib/routine-store";
import {
  getReflectionsSnapshot,
  getServerReflectionsSnapshot,
  subscribeReflections,
} from "@/lib/storage/reflections";
import {
  getServerStickersSnapshot,
  getStickersSnapshot,
  subscribeStickers,
} from "@/lib/storage/stickers";
import {
  getServerTasksSnapshot,
  getTasksSnapshot,
  subscribeTasks,
} from "@/lib/storage/tasks";

type View = "주간" | "월간";
const noopSubscribe = () => () => {};

function RecordsContent() {
  const today = useSeoulToday();
  const tasks = useSyncExternalStore(subscribeTasks, getTasksSnapshot, getServerTasksSnapshot);
  const reflections = useSyncExternalStore(
    subscribeReflections,
    getReflectionsSnapshot,
    getServerReflectionsSnapshot,
  );
  const stickers = useSyncExternalStore(subscribeStickers, getStickersSnapshot, getServerStickersSnapshot);
  const { routines } = useRoutines();
  const [view, setView] = useState<View>("주간");

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        aria-label="기록 보기"
        variant="outline"
        spacing={1}
        className="grid w-full grid-cols-2 md:mx-auto md:max-w-[480px]"
        value={[view]}
        onValueChange={(next) => setView((next[0] as View | undefined) ?? view)}
      >
        {(["주간", "월간"] as const).map((v) => (
          <ToggleGroupItem
            key={v}
            value={v}
            className="aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {v}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {view === "주간" ? (
        <WeekView tasks={tasks} routines={routines} today={today} />
      ) : (
        <MonthView tasks={tasks} reflections={reflections} stickers={stickers} today={today} />
      )}
    </div>
  );
}

export function RecordsScreen() {
  // localStorage는 브라우저에서만 읽을 수 있으므로 처음 그릴 때까지 비워 둔다.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return <div data-wide>{hydrated ? <RecordsContent /> : null}</div>;
}
