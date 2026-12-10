import { STICKER_INFO, type AnyStickerKind } from "@/lib/stickers";
import { cn } from "@/lib/utils";

/** 스티커 종류를 이모지와 이름으로 보여 주는 칩. 색은 종류마다 정해져 있다. */
export function StickerTag({
  kind,
  suffix,
  className,
}: {
  kind: AnyStickerKind;
  /** 이름 뒤에 붙는 글. 예: 종류별 개수 */
  suffix?: string | number;
  className?: string;
}) {
  const info = STICKER_INFO[kind];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-xs text-primary-foreground",
        info.color,
        className,
      )}
    >
      {`${info.emoji} ${info.name}${suffix === undefined ? "" : ` ${suffix}`}`}
    </span>
  );
}
