/**
 * 기록 화면 확인용 예시 데이터를 브라우저에 넣고 지우는 개발용 스크립트.
 *
 *   bun scripts/seed-records.ts            # 무엇을 넣을지만 보여 준다(아무것도 바꾸지 않는다)
 *   bun scripts/seed-records.ts --snippet  # 브라우저 콘솔에 붙여 넣을 넣기 코드를 출력한다
 *   bun scripts/seed-records.ts --clear    # 브라우저 콘솔에 붙여 넣을 지우기 코드를 출력한다
 *
 * 데이터가 브라우저 localStorage에 있으므로 이 스크립트가 직접 쓰지는 못한다.
 * 앱 화면에는 드러나지 않는다.
 */
import { SAMPLE_PREFIX, buildSampleRecords } from "../lib/sample-records";
import { seoulDateKey } from "../lib/routines";

const TASKS_KEY = "steady:tasks:v1";
const ROUTINES_KEY = "steady.routines.v1";

const today = seoulDateKey(new Date());
const { routines, tasks } = buildSampleRecords(today);
const mode = process.argv[2];

if (mode === "--clear") {
  console.log(`(() => {
  // 예시 루틴이 오늘 화면에서 만든 할 일(routineId가 예시 루틴)도 함께 지운다.
  const keep = (key) => JSON.stringify(JSON.parse(localStorage.getItem(key) ?? "[]").filter((x) => !x.id.startsWith(${JSON.stringify(SAMPLE_PREFIX)}) && !(x.routineId ?? "").startsWith(${JSON.stringify(SAMPLE_PREFIX)})));
  localStorage.setItem(${JSON.stringify(TASKS_KEY)}, keep(${JSON.stringify(TASKS_KEY)}));
  localStorage.setItem(${JSON.stringify(ROUTINES_KEY)}, keep(${JSON.stringify(ROUTINES_KEY)}));
  location.reload();
})();`);
} else if (mode === "--snippet") {
  console.log(`(() => {
  const merge = (key, add) => {
    const now = JSON.parse(localStorage.getItem(key) ?? "[]").filter((x) => !x.id.startsWith(${JSON.stringify(SAMPLE_PREFIX)}));
    localStorage.setItem(key, JSON.stringify([...now, ...add]));
  };
  merge(${JSON.stringify(ROUTINES_KEY)}, ${JSON.stringify(routines)});
  merge(${JSON.stringify(TASKS_KEY)}, ${JSON.stringify(tasks)});
  location.reload();
})();`);
} else {
  const dates = tasks.map((t) => t.date).sort();
  const done = tasks.filter((t) => t.done).length;
  console.log("넣을 예시 데이터 (아직 아무것도 바꾸지 않았습니다)");
  console.log(`- 기간: ${dates[0]} ~ ${dates.at(-1)} (오늘 ${today} 이전 14일)`);
  console.log(`- 루틴 ${routines.length}개: ${routines.map((r) => r.title).join(", ")}`);
  console.log(`- 할 일 ${tasks.length}개 (완료 ${done}개, 안 함 ${tasks.length - done}개)`);
  console.log(`- 모든 항목의 id가 "${SAMPLE_PREFIX}"로 시작해서 --clear로 이 항목만 지울 수 있습니다.`);
  console.log("넣으려면 --snippet, 지우려면 --clear를 붙여 실행하세요.");
}
