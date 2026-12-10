import { MomGate } from "@/components/mom/mom-gate";
import { MomShell } from "@/components/mom/mom-shell";

export default function MomLayout({ children }: LayoutProps<"/mom">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-background">
      <MomGate>
        <MomShell>{children}</MomShell>
      </MomGate>
    </div>
  );
}
