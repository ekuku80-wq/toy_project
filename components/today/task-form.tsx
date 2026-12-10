"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SUBJECTS, ZONES, type Subject, type Zone } from "@/lib/today";

export type NewTask = {
  title: string;
  subject: Subject;
  zone: Zone;
  memo: string;
};

export function TaskForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (task: NewTask) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<Subject>("수학");
  const [zone, setZone] = useState<Zone>("아침");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("제목을 적어 주세요.");
      return;
    }
    onSubmit({ title: trimmed, subject, zone, memo: memo.trim() });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 border bg-card p-4">
      <FieldGroup className="gap-5">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="task-title">제목</FieldLabel>
          <Input
            id="task-title"
            value={title}
            placeholder="예: 수학 익힘책"
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              setTitle(event.target.value);
              setError("");
            }}
          />
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
        <Field>
          <FieldLabel>과목</FieldLabel>
          <ToggleGroup
            variant="outline"
            className="flex-wrap"
            value={[subject]}
            onValueChange={(value) => {
              if (value[0]) setSubject(value[0] as Subject);
            }}
          >
            {SUBJECTS.map((name) => (
              <ToggleGroupItem key={name} value={name} className="aria-pressed:bg-primary aria-pressed:text-primary-foreground hover:aria-pressed:bg-primary">
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel>시간대</FieldLabel>
          <ToggleGroup
            variant="outline"
            value={[zone]}
            onValueChange={(value) => {
              if (value[0]) setZone(value[0] as Zone);
            }}
          >
            {ZONES.map((name) => (
              <ToggleGroupItem key={name} value={name} className="aria-pressed:bg-primary aria-pressed:text-primary-foreground hover:aria-pressed:bg-primary">
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel htmlFor="task-memo">메모 (선택)</FieldLabel>
          <Input
            id="task-memo"
            value={memo}
            placeholder="예: 30~35쪽"
            onChange={(event) => setMemo(event.target.value)}
          />
        </Field>
      </FieldGroup>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button type="submit" className="flex-1">
          추가하기
        </Button>
      </div>
    </form>
  );
}
