import { AppShell } from "@/components/app-shell";

export default function ChildLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
