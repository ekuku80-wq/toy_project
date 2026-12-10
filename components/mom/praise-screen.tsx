"use client";

import { useState, useSyncExternalStore } from "react";

import { StickerPicker } from "@/components/mom/sticker-picker";
import { SubjectChip } from "@/components/routines/subject-chip";
import { StickerTag } from "@/components/stickers/sticker-tag";
import { useSeoulToday } from "@/components/today/use-seoul-today";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MOOD_LABELS, MOODS, monthDayLabel, reflectionOn } from "@/lib/reflections";
import { WEEKDAY_LABELS } from "@/lib/routines";
import {
  getReflectionsSnapshot,
  getServerReflectionsSnapshot,
  subscribeReflections,
} from "@/lib/storage/reflections";
import {
  getServerStickersSnapshot,
  getStickersSnapshot,
  saveStickers,
  subscribeStickers,
} from "@/lib/storage/stickers";
import { getServerTasksSnapshot, getTasksSnapshot, subscribeTasks } from "@/lib/storage/tasks";
import {
  STICKER_INFO,
  stickerFor,
  upsertSticker,
  type StickerKind,
  type StickerTarget,
} from "@/lib/stickers";
import { addDays, summarize } from "@/lib/today";

/** "2026-12-10" → "12월 10일 (목)" */
function dateLabel(date: string): string {
  const weekday = WEEKDAY_LABELS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
  return `${monthDayLabel(date)} (${weekday})`;
}

const noopSubscribe = () => () => {};

export function PraiseScreen() {
  // localStorage는 브라우저에서만 읽을 수 있으므로 처음 그릴 때까지 비워 둔다.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return hydrated ? <PraiseContent /> : null;
}

function PraiseContent() {
  const today = useSeoulToday();
  const tasks = useSyncExternalStore(subscribeTasks, getTasksSnapshot, getServerTasksSnapshot);
  const reflections = useSyncExternalStore(
    subscribeReflections,
    getReflectionsSnapshot,
    getServerReflectionsSnapshot,
  );
  const stickers = useSyncExternalStore(subscribeStickers, getStickersSnapshot, getServerStickersSnapshot);

  const [picked, setPicked] = useState<string | null>(null);
  // 열려 있는 스티커 입력. 하루 돌아보기는 "reflection", 할 일은 그 할 일의 id다.
  const [open, setOpen] = useState<string | null>(null);
  const date = picked && picked <= today ? picked : today;

  const dayTasks = tasks.filter((t) => t.date === date);
  const stat = summarize(dayTasks);
  const doneTasks = dayTasks.filter((t) => t.done);
  const reflection = reflectionOn(reflections, date);
  const reflectionSticker = stickerFor(stickers, "reflection", date);

  function go(by: number) {
    setPicked(addDays(date, by));
    setOpen(null);
  }

  function attach(targetType: StickerTarget, targetId: string, kind: StickerKind, note: string) {
    saveStickers(upsertSticker(stickers, { targetType, targetId, date, kind, note }));
    setOpen(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 bg-peach p-4 text-primary-foreground">
        <div>
          <p className="text-sm">{`엄마 화면 · ${monthDayLabel(date)}`}</p>
          <h1 className="font-heading text-2xl font-semibold">칭찬하기</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="전날" onClick={() => go(-1)}>
            ‹
          </Button>
          <p className="flex-1 bg-card/70 py-2 text-center text-sm font-semibold">{dateLabel(date)}</p>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="다음 날"
            disabled={date >= today}
            onClick={() => go(1)}
          >
            ›
          </Button>
        </div>
      </header>

      <section aria-label="하루 돌아보기">
        <Card size="sm" className="gap-3 px-4">
          <h2 className="font-semibold">하루 돌아보기</h2>
          {reflection ? (
            <>
              <p className="font-semibold tabular-nums">
                {stat.total > 0
                  ? `${stat.total}개 중 ${stat.done}개 완료 · ${stat.percent}%`
                  : "이 날은 할 일이 없었어요"}
              </p>
              <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="border bg-muted px-2 py-1.5">
                  <dt className="text-xs text-muted-foreground">집중</dt>
                  <dd className="font-semibold tabular-nums">{`${reflection.focus}/5`}</dd>
                </div>
                <div className="border bg-muted px-2 py-1.5">
                  <dt className="text-xs text-muted-foreground">이해</dt>
                  <dd className="font-semibold tabular-nums">{`${reflection.understanding}/5`}</dd>
                </div>
                <div className="border bg-muted px-2 py-1.5">
                  <dt className="text-xs text-muted-foreground">기분</dt>
                  <dd className="font-semibold">
                    <span aria-hidden="true">{MOODS[reflection.mood - 1]}</span>
                    <span className="sr-only">{MOOD_LABELS[reflection.mood - 1]}</span>
                  </dd>
                </div>
              </dl>
              <p className="bg-muted px-3 py-2 text-sm break-words">
                <span className="block text-xs text-muted-foreground">잘한 점</span>
                {reflection.good}
              </p>
              {reflectionSticker && open !== "reflection" ? (
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <StickerTag kind={reflectionSticker.kind} className="self-start" />
                    {reflectionSticker.note ? (
                      <p className="text-sm break-words">{`“${reflectionSticker.note}”`}</p>
                    ) : null}
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setOpen("reflection")}>
                    바꾸기
                  </Button>
                </div>
              ) : (
                <StickerPicker
                  key={`reflection-${date}`}
                  name="하루 돌아보기"
                  current={reflectionSticker}
                  onSubmit={(kind, note) => attach("reflection", date, kind, note)}
                  onCancel={reflectionSticker ? () => setOpen(null) : undefined}
                />
              )}
            </>
          ) : (
            <p className="bg-muted px-3 py-3 text-sm text-muted-foreground">
              이 날은 하루 돌아보기를 쓰지 않았어요. 완료한 할 일에는 스티커를 붙일 수 있어요.
            </p>
          )}
        </Card>
      </section>

      <section aria-label="완료한 할 일">
        <Card size="sm" className="gap-3 px-4">
          <h2 className="font-semibold">{`완료한 할 일 · ${doneTasks.length}개`}</h2>
          {doneTasks.length === 0 ? (
            <p className="bg-muted px-3 py-3 text-sm text-muted-foreground">완료한 할 일이 아직 없어요</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {doneTasks.map((task) => {
                const sticker = stickerFor(stickers, "task", task.id);
                const titleId = `praise-title-${task.id}`;
                return (
                  <li key={task.id} className="flex flex-col gap-3 border px-3 py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span id={titleId} className="font-semibold break-words">
                          {task.title}
                        </span>
                        {task.memo ? (
                          <span className="text-xs break-words text-muted-foreground">{task.memo}</span>
                        ) : null}
                        <SubjectChip subject={task.subject} className="self-start" />
                      </div>
                      {sticker ? (
                        <button
                          type="button"
                          aria-label={`${STICKER_INFO[sticker.kind].name} 스티커 바꾸기`}
                          aria-describedby={titleId}
                          onClick={() => setOpen(open === task.id ? null : task.id)}
                          className="outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                          <StickerTag kind={sticker.kind} />
                        </button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-describedby={titleId}
                          className="border-dashed"
                          onClick={() => setOpen(open === task.id ? null : task.id)}
                        >
                          누르면 붙이기
                        </Button>
                      )}
                    </div>
                    {sticker?.note && open !== task.id ? (
                      <p className="text-sm break-words">{`“${sticker.note}”`}</p>
                    ) : null}
                    {open === task.id ? (
                      <StickerPicker
                        key={`${task.id}-${sticker?.kind ?? ""}`}
                        name={task.title}
                        current={sticker}
                        onSubmit={(kind, note) => attach("task", task.id, kind, note)}
                        onCancel={() => setOpen(null)}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
