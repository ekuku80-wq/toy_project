"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  SUBJECTS,
  WEEKDAY_LABELS,
  ZONES,
  frequencyLabel,
  validateRoutineInput,
  type Routine,
  type RoutineErrors,
  type Subject,
  type Zone,
} from "@/lib/routines";

export type RoutineFormValues = {
  title: string;
  subject: Subject;
  zone: Zone;
  days: number[];
};

type Props = {
  /** 있으면 고치기, 없으면 새로 추가. */
  routine?: Routine;
  onSave: (values: RoutineFormValues) => void;
  onCancel: () => void;
  onDelete?: () => void;
};

const pressed = "aria-pressed:bg-primary aria-pressed:text-primary-foreground";

export function RoutineForm({ routine, onSave, onCancel, onDelete }: Props) {
  const [title, setTitle] = useState(routine?.title ?? "");
  const [subject, setSubject] = useState<Subject | null>(routine?.subject ?? null);
  const [zone, setZone] = useState<Zone>(routine?.zone ?? "아침");
  const [days, setDays] = useState<number[]>(routine?.days ?? []);
  const [errors, setErrors] = useState<RoutineErrors>({});

  function clearError(key: keyof RoutineErrors) {
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateRoutineInput({ title, subject, zone, days });
    setErrors(found);
    if (Object.keys(found).length > 0 || subject === null) return;
    onSave({ title, subject, zone, days });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">매주 반복하는 공부</p>
        <h1 className="font-heading text-xl font-semibold">{routine ? "루틴 고치기" : "루틴 추가"}</h1>
      </header>

      <FieldGroup className="gap-6">
        <Field data-invalid={errors.title ? true : undefined}>
          <FieldLabel htmlFor="routine-title">과제명</FieldLabel>
          <Input
            id="routine-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError("title");
            }}
            placeholder="예: 영단어 외우기"
            aria-invalid={errors.title ? true : undefined}
            autoComplete="off"
          />
          {errors.title && <FieldError>{errors.title}</FieldError>}
        </Field>

        <Field data-invalid={errors.subject ? true : undefined}>
          <FieldLabel id="routine-subject-label">과목</FieldLabel>
          <ToggleGroup
            aria-labelledby="routine-subject-label"
            variant="outline"
            spacing={1}
            className="w-full flex-wrap"
            value={subject ? [subject] : []}
            onValueChange={(next) => {
              setSubject((next[0] as Subject | undefined) ?? subject);
              clearError("subject");
            }}
          >
            {SUBJECTS.map((s) => (
              <ToggleGroupItem key={s} value={s} className={pressed}>
                {s}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {errors.subject && <FieldError>{errors.subject}</FieldError>}
        </Field>

        <Field>
          <FieldLabel id="routine-zone-label">시간대</FieldLabel>
          <ToggleGroup
            aria-labelledby="routine-zone-label"
            variant="outline"
            spacing={1}
            className="w-full"
            value={[zone]}
            onValueChange={(next) => setZone((next[0] as Zone | undefined) ?? zone)}
          >
            {ZONES.map((z) => (
              <ToggleGroupItem key={z} value={z} className={`flex-1 ${pressed}`}>
                {z}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>

        <Field data-invalid={errors.days ? true : undefined}>
          <FieldLabel id="routine-days-label">요일</FieldLabel>
          <ToggleGroup
            multiple
            aria-labelledby="routine-days-label"
            variant="outline"
            spacing={1}
            className="grid w-full grid-cols-7"
            value={days.map(String)}
            onValueChange={(next) => {
              setDays(next.map(Number));
              clearError("days");
            }}
          >
            {WEEKDAY_LABELS.map((label, index) => (
              <ToggleGroupItem
                key={label}
                value={String(index)}
                aria-label={`${label}요일`}
                className={`min-w-0 px-0 ${pressed}`}
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {errors.days ? (
            <FieldError>{errors.days}</FieldError>
          ) : (
            <p className="text-xs text-muted-foreground">
              {days.length > 0
                ? `${frequencyLabel(days)} · 고른 요일마다 오늘 할 일에 들어와요`
                : "고른 요일마다 오늘 할 일에 들어와요"}
            </p>
          )}
        </Field>
      </FieldGroup>

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onCancel}>
          취소
        </Button>
        <Button type="submit" size="lg" className="flex-[2]">
          저장하기
        </Button>
      </div>

      {routine && onDelete && (
        <AlertDialog>
          <AlertDialogTrigger render={<Button type="button" variant="ghost" />}>
            이 루틴 삭제
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>“{routine.title}” 루틴을 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                이미 오늘 할 일로 만들어진 할 일은 그대로 남아요. 앞으로는 들어오지 않아요.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>그만두기</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete}>삭제</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </form>
  );
}
