"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MAX_NOTE, STICKER_INFO, STICKER_KINDS, type Sticker, type StickerKind } from "@/lib/stickers";
import { cn } from "@/lib/utils";

/**
 * 스티커 5종 중 하나와 한마디(선택)를 골라 붙이는 입력.
 * current가 있으면 이미 붙은 스티커를 바꾸는 입력이다.
 */
export function StickerPicker({
  name,
  current,
  onSubmit,
  onCancel,
}: {
  /** 스티커를 붙이는 대상의 이름. 접근성 이름에 쓴다. */
  name: string;
  current?: Sticker;
  onSubmit: (kind: StickerKind, note: string) => void;
  onCancel?: () => void;
}) {
  const [kind, setKind] = useState<StickerKind | null>(
    current && current.kind !== "day" ? current.kind : null,
  );
  const [note, setNote] = useState(current?.note ?? "");
  const noteId = useId();

  return (
    <form
      role="group"
      aria-label={`${name} 스티커 고르기`}
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (kind) onSubmit(kind, note);
      }}
    >
      <div className="flex flex-wrap gap-1.5">
        {STICKER_KINDS.map((k) => {
          const info = STICKER_INFO[k];
          return (
            <button
              key={k}
              type="button"
              aria-label={`${info.name} 고르기`}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "inline-flex min-h-10 items-center gap-1 border-2 border-transparent px-3 text-sm text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                info.color,
                kind === k && "border-foreground font-semibold",
              )}
            >
              <span aria-hidden="true">{info.emoji}</span>
              {info.name}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {kind ? STICKER_INFO[kind].hint : "스티커를 하나 골라 주세요"}
      </p>
      <Field>
        <FieldLabel htmlFor={noteId}>한마디 (선택)</FieldLabel>
        <Input
          id={noteId}
          value={note}
          maxLength={MAX_NOTE}
          autoComplete="off"
          placeholder="아이에게 남길 한마디"
          onChange={(e) => setNote(e.target.value)}
        />
        <span className="text-right text-xs text-muted-foreground tabular-nums">
          {note.length}/{MAX_NOTE}
        </span>
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={kind === null} className="flex-1">
          {current ? "스티커 바꾸기" : "스티커 붙이기"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            닫기
          </Button>
        ) : null}
      </div>
    </form>
  );
}
