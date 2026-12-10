"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { SubjectChip } from "@/components/routines/subject-chip";
import { Overview } from "@/components/today/overview";
import { TaskForm, type NewTask } from "@/components/today/task-form";
import { useSeoulToday } from "@/components/today/use-seoul-today";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { reflectionOn } from "@/lib/reflections";
import { loadRoutines, saveRoutines, useRoutines } from "@/lib/routine-store";
import { planRoutineTasks } from "@/lib/routine-generation";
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
  loadTasks,
  saveTasks,
  subscribeTasks,
} from "@/lib/storage/tasks";
import { hasNewSticker } from "@/lib/stickers";
import {
  ZONES,
  newTaskId,
  seoulDate,
  seoulDateLabel,
  streakDays,
  summarize,
} from "@/lib/today";

function TodayContent() {
  const today = useSeoulToday();
  const allTasks = useSyncExternalStore(
    subscribeTasks,
    getTasksSnapshot,
    getServerTasksSnapshot
  );
  const reflections = useSyncExternalStore(
    subscribeReflections,
    getReflectionsSnapshot,
    getServerReflectionsSnapshot
  );
  const { routines } = useRoutines();
  const stickers = useSyncExternalStore(
    subscribeStickers,
    getStickersSnapshot,
    getServerStickersSnapshot
  );
  const reviewed = reflectionOn(reflections, today) !== undefined;
  const [adding, setAdding] = useState(false);

  // 오늘 화면을 열 때(자정을 넘겨 날짜가 바뀔 때도) 오늘 요일의 켜진 루틴을 오늘 할 일로 만든다.
  useEffect(() => {
    if (!today) return;
    const plan = planRoutineTasks(loadRoutines(), loadTasks(), today, newTaskId);
    if (!plan) return;
    saveTasks(plan.tasks);
    saveRoutines(plan.routines);
  }, [today]);

  const tasks = allTasks.filter((task) => task.date === today);
  const { total, done, percent } = summarize(tasks);
  const streak = streakDays(allTasks, today);

  function addTask(fields: NewTask) {
    saveTasks([
      ...allTasks,
      {
        id: newTaskId(),
        date: seoulDate(new Date()),
        ...fields,
        done: false,
        doneAt: null,
      },
    ]);
    setAdding(false);
  }

  function toggleTask(id: string) {
    saveTasks(
      allTasks.map((task) =>
        task.id === id
          ? {
              ...task,
              done: !task.done,
              doneAt: task.done ? null : new Date().toISOString(),
            }
          : task
      )
    );
  }

  function deleteTask(id: string) {
    saveTasks(allTasks.filter((task) => task.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">{seoulDateLabel(new Date(`${today}T12:00:00+09:00`))}</p>
          <h1 className="font-heading text-2xl font-semibold">오늘 할 일</h1>
        </div>
        <Link href="/mom" className={buttonVariants({ variant: "outline", size: "sm" })}>
          엄마
        </Link>
      </header>

      {hasNewSticker(stickers) ? (
        <Link
          href="/stickers"
          className="bg-butter px-4 py-3 text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          🌼 새 스티커가 왔어요
        </Link>
      ) : null}

      {total > 0 ? (
        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-baseline gap-2">
              <strong className="text-lg">{`${total}개 중 ${done}개 완료`}</strong>
              <span className="text-muted-foreground">{`· ${percent}%`}</span>
            </p>
            {streak > 0 ? (
              <Badge className="bg-chart-3 px-2.5 py-1 text-xs tracking-normal text-accent-foreground">
                {`꾸준히 ${streak}일째`}
              </Badge>
            ) : null}
          </div>
          <Progress
            value={percent}
            aria-label="오늘 완료율"
            className="[&_[data-slot=progress-indicator]]:bg-chart-2 [&_[data-slot=progress-track]]:h-2"
          />
        </Card>
      ) : (
        <Empty className="border p-8">
          <EmptyHeader>
            <EmptyTitle>오늘 할 일이 아직 없어요</EmptyTitle>
            <EmptyDescription>아래 버튼으로 오늘 할 공부를 추가해 보세요.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <Overview
        tasks={allTasks}
        routines={routines}
        reflections={reflections}
        stickers={stickers}
        today={today}
      />

      {ZONES.map((zone) => {
        const zoneTasks = tasks.filter((task) => task.zone === zone);
        if (zoneTasks.length === 0) return null;
        return (
          <section key={zone} aria-label={zone} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">{zone}</h2>
            <ul className="flex flex-col gap-2">
              {zoneTasks.map((task) => (
                <li key={task.id}>
                  <Card size="sm" className="flex-row items-start gap-3 px-3">
                    <Checkbox
                      aria-label={`${task.title} 완료`}
                      checked={task.done}
                      onCheckedChange={() => toggleTask(task.id)}
                      className="mt-0.5 size-6 data-checked:border-chart-2 data-checked:bg-chart-2 data-checked:text-foreground"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span
                        className={
                          task.done
                            ? "font-medium break-words text-muted-foreground line-through"
                            : "font-semibold break-words"
                        }
                      >
                        {task.title}
                      </span>
                      {task.routineId ? (
                        <span className="text-xs text-muted-foreground">🔁 루틴</span>
                      ) : null}
                      {task.memo ? (
                        <span className="text-xs break-words text-muted-foreground">
                          {task.memo}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <SubjectChip subject={task.subject} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        aria-label={`${task.title} 삭제`}
                        onClick={() => deleteTask(task.id)}
                      >
                        삭제
                      </Button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {adding ? (
        <TaskForm onSubmit={addTask} onCancel={() => setAdding(false)} />
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-full border-dashed"
          onClick={() => setAdding(true)}
        >
          + 할 일 추가
        </Button>
      )}

      <Link href="/review" className={buttonVariants({ size: "lg", variant: "outline" })}>
        <span aria-hidden="true">🪞</span>
        {reviewed ? "하루 돌아보기 고치기" : "하루 돌아보기 쓰기"}
      </Link>
    </div>
  );
}

const noopSubscribe = () => () => {};

export function TodayScreen() {
  // localStorage는 브라우저에서만 읽을 수 있다. 서버 렌더링과 어긋나지 않도록
  // 브라우저에서 처음 그릴 때까지 화면을 비워 둔다.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  return hydrated ? <TodayContent /> : null;
}
