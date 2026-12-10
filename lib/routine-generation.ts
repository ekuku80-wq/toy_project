import { markGenerated, routinesDueOn, type Routine } from "@/lib/routines";
import type { Task } from "@/lib/today";

/**
 * 오늘 화면을 열 때 오늘 요일의 켜진 루틴을 오늘 할 일로 만든다.
 * 할 일을 만들어야 하는 루틴이 없으면 null을 돌려준다.
 *
 * - 루틴 내용은 만들 때 복사해 두므로, 루틴을 나중에 고쳐도 이미 만든 할 일은 바뀌지 않는다.
 * - 같은 날 이미 만든 루틴(`lastGeneratedDate`)은 다시 만들지 않는다. 오늘 만든 할 일을 지워도 되살리지 않는다.
 * - 지난 날짜는 채우지 않는다. 오늘 하나만 다룬다.
 */
export function planRoutineTasks(
  routines: Routine[],
  tasks: Task[],
  today: string,
  newId: () => string,
): { routines: Routine[]; tasks: Task[] } | null {
  const due = routinesDueOn(routines, today);
  if (due.length === 0) return null;

  // 기록이 어긋나 같은 루틴의 오늘 할 일이 이미 있으면 한 번 더 만들지 않는다.
  const alreadyThere = new Set(
    tasks.filter((t) => t.date === today && t.routineId).map((t) => t.routineId),
  );

  const created: Task[] = due
    .filter((r) => !alreadyThere.has(r.id))
    .map((r) => ({
      id: newId(),
      date: today,
      title: r.title,
      subject: r.subject,
      zone: r.zone,
      memo: "",
      done: false,
      doneAt: null,
      routineId: r.id,
    }));

  return {
    routines: markGenerated(
      routines,
      due.map((r) => r.id),
      today,
    ),
    tasks: [...tasks, ...created],
  };
}
