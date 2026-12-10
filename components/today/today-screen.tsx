"use client";

import { useRef, useState } from "react";

import { SubjectChip } from "@/components/routines/subject-chip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SUBJECTS, type Subject } from "@/lib/routines";
import { saveTasks, useTasks, useToday } from "@/lib/task-store";
import {
  addDays,
  addTask,
  formatDateHeading,
  newId,
  progress,
  recentTitles,
  removeTask,
  tasksOn,
  toggleTask,
  updateTask,
  type Task,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";

const pressed = "aria-pressed:bg-primary aria-pressed:text-primary-foreground";

type Day = "오늘" | "내일";
type FormState = {
  day: Day | null;
  subject: Subject | null;
  title: string;
  range: string;
  editingId: string | null;
};
const EMPTY_FORM: FormState = { day: null, subject: null, title: "", range: "", editingId: null };

export function TodayScreen() {
  const tasks = useTasks();
  const today = useToday();
  if (!tasks || !today) {
    return <p className="py-16 text-center text-muted-foreground">불러오는 중이에요</p>;
  }
  return <TodayPanel tasks={tasks} today={today} />;
}

function TodayPanel({ tasks, today }: { tasks: Task[]; today: string }) {
  const tomorrow = addDays(today, 1);
  const todayTasks = tasksOn(tasks, today);
  const tomorrowTasks = tasksOn(tasks, tomorrow);
  const stat = progress(tasks, today);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  const day: Day = form.day ?? (todayTasks.length === 0 ? "오늘" : "내일");
  const editing = form.editingId !== null;
  const canSubmit = form.subject !== null && form.title.trim() !== "";
  const suggestions = form.subject ? recentTitles(tasks, form.subject).slice(0, 6) : [];

  function startEdit(t: Task) {
    setForm({ day: null, subject: t.subject, title: t.title, range: t.range, editingId: t.id });
    formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || form.subject === null) return;
    const base = { subject: form.subject, title: form.title.trim(), range: form.range.trim() };
    if (form.editingId) {
      saveTasks(updateTask(tasks, form.editingId, base));
    } else {
      saveTasks(addTask(tasks, { ...base, date: day === "오늘" ? today : tomorrow }, newId()));
    }
    setForm({ ...EMPTY_FORM, day: form.day });
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-sm text-muted-foreground">{formatDateHeading(today)}</p>
        <h1 className="font-heading text-2xl font-semibold">오늘 할 일</h1>
      </header>

      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <p className="font-semibold tabular-nums">
            {stat.total}개 중 {stat.done}개 완료 · {stat.percent}%
          </p>
          <div className="h-2 bg-muted" aria-hidden="true">
            <div className="h-full bg-mint" style={{ width: `${stat.percent}%` }} />
          </div>
          {stat.allDone && (
            <p role="status" className="bg-butter px-3 py-2 text-sm text-primary-foreground">
              <span aria-hidden="true">🌟 </span>
              <b>스티커를 받았어요</b>
              <span className="block">오늘 할 일을 모두 마쳤어요</span>
            </p>
          )}
        </CardContent>
      </Card>

      <section aria-label="오늘 할 일 목록" className="flex flex-col gap-2">
        {todayTasks.length === 0 ? (
          <div className="flex flex-col items-center gap-1 border border-dashed px-4 py-6 text-center">
            <p className="font-semibold">오늘 할 일이 아직 없어요</p>
            <p className="text-sm text-muted-foreground">아래에서 오늘 할 일을 추가하면 이곳에 보여요</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {todayTasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                onToggle={() => saveTasks(toggleTask(tasks, t.id))}
                onEdit={() => startEdit(t)}
                onRemove={() => saveTasks(removeTask(tasks, t.id))}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-label="내일 계획" className="flex flex-col gap-2">
        <h2 className="font-heading text-lg font-semibold">
          내일 계획{" "}
          <span className="text-sm font-normal text-muted-foreground">{formatDateHeading(tomorrow)}</span>
        </h2>
        {tomorrowTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">내일 할 일을 미리 정해 두면 여기에 보여요</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {tomorrowTasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                onEdit={() => startEdit(t)}
                onRemove={() => saveTasks(removeTask(tasks, t.id))}
              />
            ))}
          </ul>
        )}
      </section>

      <Card>
        <CardContent>
          <form ref={formRef} onSubmit={submit} className="flex flex-col gap-5">
            <h2 className="font-heading text-lg font-semibold">{editing ? "할 일 고치기" : "할 일 추가"}</h2>
            <FieldGroup className="gap-5">
              {!editing && (
                <Field>
                  <FieldLabel id="task-day-label">추가할 날</FieldLabel>
                  <ToggleGroup
                    aria-labelledby="task-day-label"
                    variant="outline"
                    spacing={1}
                    value={[day]}
                    onValueChange={(next) => setForm({ ...form, day: (next[0] as Day | undefined) ?? day })}
                  >
                    {(["오늘", "내일"] as const).map((d) => (
                      <ToggleGroupItem key={d} value={d} className={pressed}>
                        {d}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </Field>
              )}

              <Field>
                <FieldLabel id="task-subject-label">과목</FieldLabel>
                <ToggleGroup
                  aria-labelledby="task-subject-label"
                  variant="outline"
                  spacing={1}
                  className="w-full flex-wrap"
                  value={form.subject ? [form.subject] : []}
                  onValueChange={(next) =>
                    setForm({ ...form, subject: (next[0] as Subject | undefined) ?? form.subject })
                  }
                >
                  {SUBJECTS.map((s) => (
                    <ToggleGroupItem key={s} value={s} className={pressed}>
                      {s}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>

              <Field>
                <FieldLabel htmlFor="task-title">할 일 이름</FieldLabel>
                <Input
                  id="task-title"
                  value={form.title}
                  placeholder="예: 수학 문제집"
                  autoComplete="off"
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
                {suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5" aria-label="이전에 쓴 이름">
                    {suggestions.map((s) => (
                      <Button
                        key={s}
                        type="button"
                        size="xs"
                        variant="outline"
                        aria-label={`${s} 다시 쓰기`}
                        onClick={() => setForm({ ...form, title: s })}
                      >
                        {s}
                      </Button>
                    ))}
                  </div>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="task-range">범위 (쪽수 등)</FieldLabel>
                <Input
                  id="task-range"
                  value={form.range}
                  placeholder="예: 12~15쪽"
                  autoComplete="off"
                  onChange={(e) => setForm({ ...form, range: e.target.value })}
                />
              </Field>
            </FieldGroup>

            <div className="flex gap-2">
              <Button type="submit" size="lg" disabled={!canSubmit} className="flex-1">
                {editing ? "수정 저장" : `${day} 할 일 추가`}
              </Button>
              {editing && (
                <Button type="button" size="lg" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
                  수정 취소
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

/** onToggle이 없으면 완료 체크 없이 보여 준다(내일 계획). */
function TaskRow({
  task,
  onToggle,
  onEdit,
  onRemove,
}: {
  task: Task;
  onToggle?: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <li className="flex items-center gap-3 border bg-card p-3">
      {onToggle && (
        <button
          type="button"
          role="checkbox"
          aria-checked={task.done}
          aria-label={task.title}
          onClick={onToggle}
          className={cn(
            "size-6 shrink-0 border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            task.done ? "border-mint bg-mint" : "border-border bg-background",
          )}
        />
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("truncate", task.done && "text-muted-foreground line-through")}>{task.title}</p>
        {task.range && <p className="text-xs text-muted-foreground">{task.range}</p>}
      </div>
      <SubjectChip subject={task.subject} />
      <div className="flex gap-1">
        <Button type="button" size="xs" variant="ghost" aria-label={`${task.title} 수정`} onClick={onEdit}>
          수정
        </Button>
        <Button type="button" size="xs" variant="ghost" aria-label={`${task.title} 삭제`} onClick={onRemove}>
          삭제
        </Button>
      </div>
    </li>
  );
}
