"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { useSeoulToday } from "@/components/today/use-seoul-today";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  buildReflection,
  MAX_TEXT,
  MOOD_LABELS,
  MOODS,
  missingFields,
  monthDayLabel,
  reflectionOn,
  SCORES,
  toDraft,
  upsertReflection,
  type ReflectionDraft,
  type Score,
} from "@/lib/reflections";
import {
  getReflectionsSnapshot,
  getServerReflectionsSnapshot,
  saveReflections,
  subscribeReflections,
} from "@/lib/storage/reflections";
import { getServerTasksSnapshot, getTasksSnapshot, subscribeTasks } from "@/lib/storage/tasks";
import { summarize } from "@/lib/today";

const sky = "h-11 flex-1 aria-pressed:bg-primary aria-pressed:text-primary-foreground";
const butter = "h-11 flex-1 text-lg aria-pressed:bg-butter aria-pressed:text-primary-foreground";

const noopSubscribe = () => () => {};

export function ReviewScreen() {
  // localStorage는 브라우저에서만 읽을 수 있다. 서버 렌더링과 어긋나지 않도록
  // 브라우저에서 처음 그릴 때까지 화면을 비워 둔다.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return hydrated ? <ReviewPanel /> : null;
}

function ReviewPanel() {
  const today = useSeoulToday();
  const allTasks = useSyncExternalStore(subscribeTasks, getTasksSnapshot, getServerTasksSnapshot);
  const reflections = useSyncExternalStore(
    subscribeReflections,
    getReflectionsSnapshot,
    getServerReflectionsSnapshot,
  );
  const router = useRouter();
  // 화면을 연 시점의 날짜로 저장한다. 자정을 넘겨 열어 두어도 쓰던 날짜가 바뀌지 않는다.
  const [date] = useState(today);
  const [draft, setDraft] = useState<ReflectionDraft>(() => toDraft(reflectionOn(reflections, date)));
  const [showMissing, setShowMissing] = useState(false);
  const stat = summarize(allTasks.filter((task) => task.date === date));
  const missing = missingFields(draft);
  const saved = reflectionOn(reflections, date) !== undefined;

  function change(patch: Partial<ReflectionDraft>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = buildReflection(date, draft);
    if (!next) {
      setShowMissing(true);
      return;
    }
    saveReflections(upsertReflection(reflections, next));
    router.push("/");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <header>
        <p className="text-sm text-muted-foreground tabular-nums">
          {monthDayLabel(date)}
          {stat.total > 0 && ` · ${stat.total}개 중 ${stat.done}개 완료`}
        </p>
        <h1 className="font-heading text-2xl font-semibold">하루 돌아보기</h1>
      </header>

      <ScoreCard
        id="focus"
        title="오늘 집중은 어땠나요?"
        label="집중"
        value={draft.focus}
        onChange={(focus) => change({ focus })}
      />
      <ScoreCard
        id="understanding"
        title="배운 내용을 얼마나 이해했나요?"
        label="이해"
        value={draft.understanding}
        onChange={(understanding) => change({ understanding })}
      />

      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <p id="mood-label" className="font-semibold">
            오늘 기분
          </p>
          <ToggleGroup
            aria-labelledby="mood-label"
            variant="outline"
            spacing={1}
            className="w-full"
            value={draft.mood ? [String(draft.mood)] : []}
            onValueChange={(next) => change({ mood: toScore(next[0]) ?? draft.mood })}
          >
            {SCORES.map((n) => (
              <ToggleGroupItem key={n} value={String(n)} aria-label={`기분 ${MOOD_LABELS[n - 1]}`} className={butter}>
                <span aria-hidden="true">{MOODS[n - 1]}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardContent>
          <Field>
            <FieldLabel htmlFor="review-good">잘한 점 한 줄</FieldLabel>
            <Input
              id="review-good"
              value={draft.good}
              maxLength={MAX_TEXT}
              placeholder="오늘 잘한 점을 적어 보세요"
              autoComplete="off"
              onChange={(e) => change({ good: e.target.value })}
            />
          </Field>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardContent>
          <Field>
            <FieldLabel htmlFor="review-next">내일 더 신경 쓸 점 (선택)</FieldLabel>
            <Input
              id="review-next"
              value={draft.next}
              maxLength={MAX_TEXT}
              placeholder="적지 않아도 괜찮아요"
              autoComplete="off"
              onChange={(e) => change({ next: e.target.value })}
            />
          </Field>
        </CardContent>
      </Card>

      {showMissing && missing.length > 0 && (
        <p role="alert" className="bg-muted px-3 py-2 text-sm">
          아직 비어 있는 항목이 있어요: {missing.join(", ")}
        </p>
      )}

      <Button type="submit" size="lg">
        {saved ? "고쳐서 저장하기" : "저장하기"}
      </Button>
    </form>
  );
}

function toScore(value: string | undefined): Score | null {
  const n = Number(value);
  return (SCORES as readonly number[]).includes(n) ? (n as Score) : null;
}

function ScoreCard({
  id,
  title,
  label,
  value,
  onChange,
}: {
  id: string;
  title: string;
  label: string;
  value: Score | null;
  onChange: (score: Score) => void;
}) {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-3">
        <p id={`${id}-label`} className="font-semibold">
          {title}
        </p>
        <ToggleGroup
          aria-labelledby={`${id}-label`}
          variant="outline"
          spacing={1}
          className="w-full"
          value={value ? [String(value)] : []}
          onValueChange={(next) => {
            const score = toScore(next[0]);
            if (score) onChange(score); // 선택한 칸을 다시 눌러도 선택은 풀리지 않는다.
          }}
        >
          {SCORES.map((n) => (
            <ToggleGroupItem key={n} value={String(n)} aria-label={`${label} ${n}점`} className={sky}>
              {n}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardContent>
    </Card>
  );
}
