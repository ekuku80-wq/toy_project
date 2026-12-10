"use client";

import { useState } from "react";

import { RoutineCard } from "@/components/routines/routine-card";
import { RoutineForm, type RoutineFormValues } from "@/components/routines/routine-form";
import { Button } from "@/components/ui/button";
import { useRoutines } from "@/lib/routine-store";
import { createRoutine, updateRoutine } from "@/lib/routines";

type View = { kind: "list" } | { kind: "add" } | { kind: "edit"; id: string };

export function RoutineScreen() {
  const { routines, loaded, update } = useRoutines();
  const [view, setView] = useState<View>({ kind: "list" });

  const back = () => setView({ kind: "list" });

  if (view.kind === "add") {
    return (
      <RoutineForm
        onCancel={back}
        onSave={(values: RoutineFormValues) => {
          update((current) => [...current, createRoutine(values, crypto.randomUUID())]);
          back();
        }}
      />
    );
  }

  if (view.kind === "edit") {
    const target = routines.find((r) => r.id === view.id);
    if (!target) {
      // 다른 탭에서 지워진 경우 목록으로 돌아간다.
      return (
        <section className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">이 루틴을 찾을 수 없어요.</p>
          <Button type="button" variant="outline" onClick={back}>
            목록으로
          </Button>
        </section>
      );
    }
    return (
      <RoutineForm
        routine={target}
        onCancel={back}
        onSave={(values) => {
          update((current) => current.map((r) => (r.id === target.id ? updateRoutine(r, values) : r)));
          back();
        }}
        onDelete={() => {
          update((current) => current.filter((r) => r.id !== target.id));
          back();
        }}
      />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">매주 반복하는 공부</p>
        <h1 className="font-heading text-xl font-semibold">내 루틴</h1>
      </header>

      {!loaded ? (
        <p className="text-sm text-muted-foreground">불러오는 중이에요.</p>
      ) : routines.length === 0 ? (
        <div className="flex flex-col gap-1 border bg-card p-4">
          <h2 className="text-sm font-semibold">첫 루틴을 만들어 보세요</h2>
          <p className="text-sm text-muted-foreground">정한 요일마다 오늘 할 일에 자동으로 들어와요.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {routines.map((routine) => (
            <li key={routine.id}>
              <RoutineCard
                routine={routine}
                onToggle={(enabled) =>
                  update((current) => current.map((r) => (r.id === routine.id ? { ...r, enabled } : r)))
                }
                onEdit={() => setView({ kind: "edit", id: routine.id })}
              />
            </li>
          ))}
        </ul>
      )}

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-12 border-2 border-dashed border-primary"
        onClick={() => setView({ kind: "add" })}
      >
        + 루틴 추가
      </Button>
    </section>
  );
}
