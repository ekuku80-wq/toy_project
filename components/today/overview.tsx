import Link from "next/link";

import { Card } from "@/components/ui/card";
import { weekStart, weekSummary } from "@/lib/records";
import { reflectionOn, type Reflection } from "@/lib/reflections";
import type { Routine } from "@/lib/routines";
import type { Sticker } from "@/lib/stickers";
import type { Task } from "@/lib/today";

type Item = { href: string; icon: string; label: string; value: string };

/** 구현된 기능을 한 번에 보여 주는 요약. 모두 저장된 기록에서 계산하고, 눌러서 해당 화면으로 간다. */
export function Overview({
  tasks,
  routines,
  reflections,
  stickers,
  today,
}: {
  tasks: Task[];
  routines: Routine[];
  reflections: Reflection[];
  stickers: Sticker[];
  today: string;
}) {
  const week = weekSummary(tasks, weekStart(today), today);
  const enabled = routines.filter((routine) => routine.enabled).length;
  const reviewed = reflectionOn(reflections, today) !== undefined;

  const items: Item[] = [
    {
      href: "/routines",
      icon: "🔁",
      label: "루틴",
      value: enabled > 0 ? `켜진 루틴 ${enabled}개` : "루틴을 추가해 보세요",
    },
    {
      href: "/records",
      icon: "📅",
      label: "이번 주 기록",
      value: week.percent === null ? "아직 기록이 없어요" : `완료율 ${week.percent}%`,
    },
    {
      href: "/review",
      icon: "🪞",
      label: "하루 돌아보기",
      value: reviewed ? "오늘 썼어요" : "오늘은 아직 안 썼어요",
    },
    {
      href: "/stickers",
      icon: "🌼",
      label: "칭찬 스티커",
      // 새 스티커 알림은 화면 위쪽 배너가 맡으므로 여기서는 개수만 보여 준다.
      value: stickers.length === 0 ? "아직 받은 스티커가 없어요" : `받은 스티커 ${stickers.length}개`,
    },
  ];

  return (
    <section aria-label="한눈에 보기" className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-muted-foreground">한눈에 보기</h2>
      <ul className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Card
                size="sm"
                className="h-full gap-1 px-3 transition-colors hover:bg-muted active:bg-muted"
              >
                <span className="flex items-center justify-between gap-1 text-sm font-semibold">
                  <span>
                    <span aria-hidden="true">{item.icon} </span>
                    {item.label}
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    ›
                  </span>
                </span>
                <span className="text-xs break-words text-muted-foreground">{item.value}</span>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
