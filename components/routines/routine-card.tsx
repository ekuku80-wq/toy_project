import { SubjectChip } from "@/components/routines/subject-chip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { WEEKDAY_LABELS, frequencyLabel, type Routine } from "@/lib/routines";
import { cn } from "@/lib/utils";

type Props = {
  routine: Routine;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
};

export function RoutineCard({ routine, onToggle, onEdit }: Props) {
  const summary = [frequencyLabel(routine.days), routine.range && `범위 ${routine.range}`, !routine.enabled && "꺼져 있어요"]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card size="sm" className={cn(!routine.enabled && "opacity-70")}>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{routine.title}</h2>
          <SubjectChip subject={routine.subject} />
          <Switch
            checked={routine.enabled}
            onCheckedChange={onToggle}
            aria-label={`${routine.title} 켜기/끄기`}
          />
        </div>
        <ul aria-label="반복하는 요일" className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((label, index) => {
            const on = routine.days.includes(index);
            return (
              <li
                key={label}
                aria-label={`${label}요일 ${on ? "반복" : "쉼"}`}
                className={cn(
                  "flex h-7 items-center justify-center border text-xs",
                  on ? "border-primary bg-primary font-semibold text-primary-foreground" : "bg-card text-muted-foreground",
                )}
              >
                {label}
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{summary}</p>
          <Button type="button" variant="ghost" size="sm" onClick={onEdit} aria-label={`${routine.title} 고치기`}>
            고치기
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
