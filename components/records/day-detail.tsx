import { SubjectChip } from "@/components/routines/subject-chip";
import { Card } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { MOODS, MOOD_LABELS, reflectionOn, type Reflection } from "@/lib/reflections";
import { WEEKDAY_LABELS } from "@/lib/routines";
import type { Task } from "@/lib/today";
import { cn } from "@/lib/utils";

function heading(date: string, done: number, total: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = WEEKDAY_LABELS[(d.getUTCDay() + 6) % 7];
  const label = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${weekday})`;
  return total === 0 ? `${label} · 할 일 없음` : `${label} · ${done}/${total} 완료`;
}

export function DayDetail({
  date,
  tasks,
  reflections,
}: {
  date: string | null;
  tasks: Task[];
  reflections: Reflection[];
}) {
  if (date === null) {
    return (
      <Empty className="border border-dashed p-6">
        <EmptyHeader>
          <EmptyTitle>날짜를 눌러 보세요</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }

  const day = tasks.filter((t) => t.date === date);
  const done = day.filter((t) => t.done).length;
  const reflection = reflectionOn(reflections, date);

  return (
    <div className="flex flex-col gap-4">
      <Card size="sm" className="px-4">
        <h2 className="text-sm font-semibold">{heading(date, done, day.length)}</h2>
        {day.length === 0 ? (
          <p className="text-sm text-muted-foreground">이 날은 할 일이 없었어요</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {day.map((task) => (
              <li key={task.id} className="flex items-center gap-3 border bg-card px-3 py-2">
                <span
                  aria-hidden="true"
                  className={cn("size-5 shrink-0 border", task.done ? "border-mint bg-mint" : "bg-card")}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className={cn("text-sm break-words", task.done && "text-muted-foreground line-through")}>
                    {task.routineId ? "🔁 " : ""}
                    {task.title}
                    <span className="sr-only">{task.done ? " 완료" : " 아직 안 함"}</span>
                  </span>
                  {task.memo ? <span className="text-xs break-words text-muted-foreground">{task.memo}</span> : null}
                </div>
                <SubjectChip subject={task.subject} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card size="sm" className="px-4">
        <h2 className="text-sm font-semibold">하루 돌아보기</h2>
        {reflection ? (
          <div className="flex flex-col gap-1 text-sm">
            <p className="flex flex-wrap gap-x-3 tabular-nums">
              <span>집중 {reflection.focus}/5</span>
              <span>이해 {reflection.understanding}/5</span>
              <span>
                기분 <span aria-hidden="true">{MOODS[reflection.mood - 1]}</span>
                <span className="sr-only">{MOOD_LABELS[reflection.mood - 1]}</span>
              </span>
            </p>
            <p className="break-words">{reflection.good}</p>
            {reflection.next ? (
              <p className="break-words text-muted-foreground">내일 더 신경 쓸 점: {reflection.next}</p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">쓴 돌아보기가 없어요</p>
        )}
      </Card>
    </div>
  );
}
