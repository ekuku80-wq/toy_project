import type { Subject } from "@/lib/routines";
import { cn } from "@/lib/utils";

const SUBJECT_COLOR: Record<Subject, string> = {
  국어: "bg-peach",
  수학: "bg-sky",
  영어: "bg-lavender",
  과학: "bg-mint",
  독서: "bg-butter",
  기타: "bg-muted",
};

export function SubjectChip({ subject, className }: { subject: Subject; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center px-2 py-0.5 text-xs text-primary-foreground",
        SUBJECT_COLOR[subject],
        className,
      )}
    >
      {subject}
    </span>
  );
}
