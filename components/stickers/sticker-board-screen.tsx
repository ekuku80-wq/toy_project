"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

import { StickerTag } from "@/components/stickers/sticker-tag";
import { useSeoulToday } from "@/components/today/use-seoul-today";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { monthDayLabel } from "@/lib/reflections";
import {
  getServerStickersSnapshot,
  getStickersSnapshot,
  loadStickers,
  saveStickers,
  subscribeStickers,
} from "@/lib/storage/stickers";
import {
  BOARD_SIZE,
  STICKER_INFO,
  STICKER_KINDS,
  boardSheet,
  countByKind,
  markAllSeen,
  monthCount,
  recentStickers,
} from "@/lib/stickers";
import { cn } from "@/lib/utils";

const RECENT_LIMIT = 5;
const noopSubscribe = () => () => {};

export function StickerBoardScreen() {
  // localStorage는 브라우저에서만 읽을 수 있으므로 처음 그릴 때까지 비워 둔다.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return hydrated ? <BoardContent /> : null;
}

function BoardContent() {
  const today = useSeoulToday();
  const stickers = useSyncExternalStore(subscribeStickers, getStickersSnapshot, getServerStickersSnapshot);

  // 스티커판을 열면 지금까지 받은 스티커를 모두 본 것으로 한다. (오늘 화면의 "새 스티커" 표시가 사라진다.)
  useEffect(() => {
    const current = loadStickers();
    const seen = markAllSeen(current);
    if (seen !== current) saveStickers(seen);
  }, []);

  const { filled, sheet, complete } = boardSheet(stickers);
  const counts = countByKind(stickers);
  const recent = recentStickers(stickers, RECENT_LIMIT);
  const month = Number(today.slice(5, 7));

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground tabular-nums">
            {`${month}월 · ${monthCount(stickers, today)}개 받음`}
          </p>
          <h1 className="font-heading text-2xl font-semibold">칭찬 스티커판</h1>
        </div>
        <Link href="/mom" className={buttonVariants({ variant: "outline", size: "sm" })}>
          엄마
        </Link>
      </header>

      <Card size="sm" className="px-4">
        <ol aria-label="스티커판 12칸" className="grid grid-cols-4 justify-items-center gap-3">
          {Array.from({ length: BOARD_SIZE }, (_, i) => {
            const sticker = sheet[i];
            if (!sticker) {
              return (
                <li
                  key={i}
                  aria-label="빈 칸"
                  className="aspect-square w-full max-w-[72px] rounded-full border-2 border-dashed border-border"
                />
              );
            }
            const info = STICKER_INFO[sticker.kind];
            return (
              <li
                key={i}
                aria-label={`${info.name} ${monthDayLabel(sticker.date)}`}
                className={cn(
                  "flex aspect-square w-full max-w-[72px] flex-col items-center justify-center rounded-full border text-primary-foreground",
                  info.color,
                )}
              >
                <span aria-hidden="true" className="text-2xl leading-none">
                  {info.emoji}
                </span>
                <span aria-hidden="true" className="mt-0.5 text-[11px] tabular-nums">
                  {`${Number(sticker.date.slice(5, 7))}/${Number(sticker.date.slice(8, 10))}`}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="text-center text-sm font-semibold">
          {complete
            ? "한 장을 완성했어요 · 다음 스티커부터 새 장이에요"
            : `12칸을 채우면 한 장 완성 · ${BOARD_SIZE - filled}칸 남았어요`}
        </p>
      </Card>

      <Card size="sm" className="gap-3 px-4">
        <h2 className="font-semibold">받은 스티커</h2>
        <ul aria-label="종류별 개수" className="flex flex-wrap gap-1.5">
          {STICKER_KINDS.map((kind) => (
            <li key={kind}>
              <StickerTag kind={kind} suffix={counts[kind]} />
            </li>
          ))}
        </ul>
      </Card>

      <Card size="sm" className="gap-3 px-4">
        <h2 className="font-semibold">엄마의 한마디</h2>
        {recent.length === 0 ? (
          <p className="bg-muted px-3 py-3 text-sm text-muted-foreground">
            아직 받은 스티커가 없어요. 엄마가 붙여 주면 여기에 모여요.
          </p>
        ) : (
          <ul aria-label="엄마의 한마디" className="flex flex-col divide-y">
            {recent.map((sticker) => (
              <li key={`${sticker.targetType}-${sticker.targetId}`} className="flex flex-col gap-0.5 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <StickerTag kind={sticker.kind} />
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {monthDayLabel(sticker.date)}
                  </span>
                </div>
                {sticker.note ? <p className="text-sm break-words">{`“${sticker.note}” — 엄마`}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
