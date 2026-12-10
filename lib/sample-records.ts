import { addDays } from "@/lib/records";
import { weekdayIndexOf, type Routine } from "@/lib/routines";
import type { Task } from "@/lib/today";

/** 확인용 예시 데이터의 id 접두사. 지울 때 이 접두사가 붙은 것만 지운다. */
export const SAMPLE_PREFIX = "sample-";

const ROUTINES: Routine[] = [
  { id: "sample-r1", title: "영단어 30개 외우기", subject: "영어", zone: "아침", days: [0, 1, 2, 3, 4, 5, 6], enabled: true, lastGeneratedDate: null },
  { id: "sample-r2", title: "수학 문제집 풀기", subject: "수학", zone: "오후", days: [0, 1, 2, 3, 4], enabled: true, lastGeneratedDate: null },
  { id: "sample-r3", title: "독서 30분", subject: "독서", zone: "저녁", days: [0, 2, 4], enabled: true, lastGeneratedDate: null },
];

const EXTRA: [Task["subject"], string][] = [
  ["국어", "비문학 지문 읽기"],
  ["과학", "실험 보고서 쓰기"],
  ["영어", "문법 워크북"],
];

/** 오늘 이전 14일(어제까지)의 루틴 할 일과 직접 추가한 할 일을 만든다. 오늘과 앞날은 건드리지 않는다. */
export function buildSampleRecords(today: string): { routines: Routine[]; tasks: Task[] } {
  const tasks: Task[] = [];
  for (let back = 14; back >= 1; back--) {
    const date = addDays(today, -back);
    const weekday = weekdayIndexOf(date);
    ROUTINES.forEach((r, ri) => {
      if (!r.days.includes(weekday)) return;
      const done = (back + ri) % 4 !== 0;
      tasks.push({
        id: `${SAMPLE_PREFIX}${date}-${r.id}`,
        date,
        title: r.title,
        subject: r.subject,
        zone: r.zone,
        memo: "",
        done,
        doneAt: done ? `${date}T12:00:00.000Z` : null,
        routineId: r.id,
      });
    });
    const extras = weekday >= 5 ? 1 : 2;
    for (let i = 0; i < extras; i++) {
      const [subject, title] = EXTRA[(back + i) % EXTRA.length];
      const done = (back * 3 + i) % 5 !== 0;
      tasks.push({
        id: `${SAMPLE_PREFIX}${date}-x${i}`,
        date,
        title,
        subject,
        zone: "오후",
        memo: i === 0 ? "2쪽" : "",
        done,
        doneAt: done ? `${date}T13:00:00.000Z` : null,
      });
    }
  }
  return { routines: ROUTINES, tasks };
}
