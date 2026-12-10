"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { hasPin, isValidPin, savePin, verifyPin } from "@/lib/pin";

const noopSubscribe = () => () => {};

/**
 * 엄마 화면 앞의 PIN 관문. 처음이면 PIN을 정하고, 아니면 PIN을 묻는다.
 * 들어온 상태는 메모리에만 두므로 화면을 새로 열면 다시 PIN을 입력한다.
 */
export function MomGate({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [unlocked, setUnlocked] = useState(false);

  if (!hydrated) return null;
  if (unlocked) return <>{children}</>;
  return (
    <main className="flex flex-1 flex-col px-4 pt-6 pb-8">
      <PinForm onUnlock={() => setUnlocked(true)} />
    </main>
  );
}

function PinForm({ onUnlock }: { onUnlock: () => void }) {
  // 처음 그릴 때 한 번만 정한다. PIN을 정한 뒤에도 같은 화면에서 바로 들어간다.
  const [creating] = useState(() => !hasPin());
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (creating) {
        if (!isValidPin(pin)) return setError("PIN은 숫자 4자리로 입력해 주세요.");
        if (pin !== again) return setError("두 번 입력한 PIN이 같지 않아요. 다시 입력해 주세요.");
        await savePin(pin);
        onUnlock();
      } else if (await verifyPin(pin)) {
        onUnlock();
      } else {
        setPin("");
        setError("PIN이 맞지 않아요. 다시 입력해 주세요.");
      }
    } catch {
      // 주소가 https나 localhost가 아니면 브라우저가 해시 기능(crypto.subtle)을 막는다.
      setError("이 주소에서는 PIN을 쓸 수 없어요. 배포된 주소나 localhost로 열어 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1 bg-peach p-4 text-primary-foreground">
        <p className="text-sm">엄마 화면</p>
        <h1 className="font-heading text-2xl font-semibold">
          {creating ? "엄마 PIN 정하기" : "엄마 화면"}
        </h1>
      </header>

      <form onSubmit={submit} noValidate>
        <Card size="sm" className="gap-4 px-4">
          <p className="text-sm text-muted-foreground">
            {creating
              ? "엄마만 들어올 수 있도록 숫자 4자리 PIN을 정해 주세요."
              : "PIN 4자리를 입력하면 칭찬하기 화면이 열려요."}
          </p>
          <Field>
            <FieldLabel htmlFor="mom-pin">PIN 4자리</FieldLabel>
            <Input
              id="mom-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </Field>
          {creating ? (
            <Field>
              <FieldLabel htmlFor="mom-pin-again">PIN 한 번 더</FieldLabel>
              <Input
                id="mom-pin-again"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={again}
                onChange={(e) => setAgain(e.target.value)}
              />
            </Field>
          ) : null}
          {error ? (
            <p role="alert" className="bg-muted px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={busy}>
            {creating ? "PIN 정하기" : "들어가기"}
          </Button>
        </Card>
      </form>

      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        아이 화면으로 돌아가기
      </Link>
    </div>
  );
}
