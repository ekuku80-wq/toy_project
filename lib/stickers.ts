import type { Task } from "@/lib/today";

/** 엄마가 붙이는 칭찬 스티커 5종 */
export const STICKER_KINDS = ["careful", "finish", "self", "grow", "best"] as const;
export type StickerKind = (typeof STICKER_KINDS)[number];
/** 아이가 할 일을 모두 마친 날 직접 받는 하루 스티커의 종류 */
export const DAY_KIND = "day" as const;
export type AnyStickerKind = StickerKind | typeof DAY_KIND;

export const STICKER_INFO: Record<
  AnyStickerKind,
  { emoji: string; name: string; hint: string; color: string }
> = {
  careful: { emoji: "🔍", name: "꼼꼼해요", hint: "메모를 남기거나 다시 확인했을 때", color: "bg-sky" },
  finish: { emoji: "🌱", name: "끝까지 했어요", hint: "어려운 걸 끝냈을 때", color: "bg-mint" },
  self: { emoji: "✋", name: "스스로 했어요", hint: "말하지 않아도 루틴을 지켰을 때", color: "bg-butter" },
  grow: { emoji: "📈", name: "많이 늘었어요", hint: "지난주보다 나아졌을 때", color: "bg-peach" },
  best: { emoji: "🌟", name: "최고의 하루", hint: "오늘 할 일을 모두 완료했을 때", color: "bg-lavender" },
  day: { emoji: "🌼", name: "하루 스티커", hint: "그날 할 일을 모두 완료했을 때 아이가 직접 받아요", color: "bg-mint" },
};

export const MAX_NOTE = 100;
/** 스티커판 한 장의 칸 수 */
export const BOARD_SIZE = 12;

export type StickerTarget = "task" | "reflection" | "day";

/**
 * 완료한 할 일 하나 또는 하루 돌아보기 하나에 붙는 칭찬 스티커. 대상당 하나다.
 * targetId는 할 일이면 그 id, 하루 돌아보기와 하루 스티커면 그 날짜다. date는 대상의 날짜(Asia/Seoul)다.
 * 목록의 순서가 받은 순서다.
 */
export type Sticker = {
  targetType: StickerTarget;
  targetId: string;
  date: string;
  kind: AnyStickerKind;
  note: string;
  /** 아이가 스티커판에서 확인했는지 */
  seen: boolean;
};

export type StickerInput = Omit<Sticker, "seen" | "kind"> & { kind: StickerKind };

export function stickerFor(
  list: Sticker[],
  targetType: StickerTarget,
  targetId: string,
): Sticker | undefined {
  return list.find((s) => s.targetType === targetType && s.targetId === targetId);
}

/** 대상에 이미 스티커가 있으면 종류와 한마디만 바꾸고, 없으면 보지 않은 스티커로 끝에 더한다. */
export function upsertSticker(list: Sticker[], input: StickerInput): Sticker[] {
  const note = input.note.trim().slice(0, MAX_NOTE);
  const exists = stickerFor(list, input.targetType, input.targetId) !== undefined;
  if (!exists) return [...list, { ...input, note, seen: false }];
  return list.map((s) =>
    s.targetType === input.targetType && s.targetId === input.targetId
      ? { ...s, kind: input.kind, note }
      : s,
  );
}

export function hasNewSticker(list: Sticker[]): boolean {
  return list.some((s) => !s.seen);
}

/** 모두 본 것으로 바꾼다. 바꿀 것이 없으면 같은 배열을 돌려준다. */
export function markAllSeen(list: Sticker[]): Sticker[] {
  return hasNewSticker(list) ? list.map((s) => (s.seen ? s : { ...s, seen: true })) : list;
}

/** 지금까지 받은 개수를 12칸씩 한 장으로 나눠, 지금 채우는 장의 칸을 돌려준다. */
export function boardSheet(list: Sticker[]): { filled: number; sheet: Sticker[]; complete: boolean } {
  if (list.length === 0) return { filled: 0, sheet: [], complete: false };
  const filled = ((list.length - 1) % BOARD_SIZE) + 1;
  return { filled, sheet: list.slice(list.length - filled), complete: filled === BOARD_SIZE };
}

/** today(YYYY-MM-DD)가 속한 달에 받은 스티커 수. 스티커 날짜(대상의 날짜)로 센다. */
export function monthCount(list: Sticker[], today: string): number {
  const month = today.slice(0, 7);
  return list.filter((s) => s.date.startsWith(month)).length;
}

export function countByKind(list: Sticker[]): Record<AnyStickerKind, number> {
  const counts: Record<AnyStickerKind, number> = { careful: 0, finish: 0, self: 0, grow: 0, best: 0, day: 0 };
  for (const s of list) counts[s.kind] += 1;
  return counts;
}

/** 엄마가 붙인 스티커 중 최신순으로 limit개. 하루 스티커는 한마디가 없어 넣지 않는다. */
export function recentStickers(list: Sticker[], limit: number): Sticker[] {
  return list.filter((s) => s.targetType !== "day").slice(-limit).reverse();
}

export function daySticker(list: Sticker[], date: string): Sticker | undefined {
  return stickerFor(list, "day", date);
}

/** 하루 스티커를 받은 날짜 모음 */
export function dayStickerDays(list: Sticker[]): Set<string> {
  return new Set(list.filter((s) => s.targetType === "day").map((s) => s.date));
}

/** 오늘까지 할 일이 하나 이상이고 모두 완료한 날짜. 최신 날짜부터. */
export function completedDays(tasks: Task[], today: string): string[] {
  const byDate = new Map<string, boolean>();
  for (const t of tasks) {
    if (t.date > today) continue;
    byDate.set(t.date, (byDate.get(t.date) ?? true) && t.done);
  }
  return [...byDate].filter(([, all]) => all).map(([date]) => date).sort().reverse();
}

/** 받은 날이면 그 하루 스티커를 없애고, 아니면 본 것으로 표시해 끝에 더한다. */
export function toggleDaySticker(list: Sticker[], date: string): Sticker[] {
  if (daySticker(list, date)) return list.filter((s) => !(s.targetType === "day" && s.targetId === date));
  return [...list, { targetType: "day", targetId: date, date, kind: DAY_KIND, note: "", seen: true }];
}

/** 스티커를 받은 날짜 모음. 한 날에 여러 개여도 한 번만 들어간다. */
export function stickerDates(list: Sticker[]): Set<string> {
  return new Set(list.map((s) => s.date));
}
