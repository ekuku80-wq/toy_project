"use client";

import { useSyncExternalStore } from "react";

import { seoulDate } from "@/lib/today";

function subscribe(onChange: () => void) {
  // 화면을 열어 둔 채 자정이 지나도 날짜가 바뀌도록 주기적으로 다시 읽고,
  // 다른 탭에서 돌아왔을 때도 바로 다시 읽는다.
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Asia/Seoul 기준 오늘 날짜 키 (YYYY-MM-DD). 자정이 지나면 바뀐다. */
export function useSeoulToday(): string {
  return useSyncExternalStore(
    subscribe,
    () => seoulDate(new Date()),
    () => ""
  );
}
