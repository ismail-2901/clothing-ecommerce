"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent
} from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface OtpFormProps {
  email: string;
}

export const INITIAL_OTP_COOLDOWN_SECONDS = 60;

export function shouldStartResendCooldown(status: number, ok: boolean): boolean {
  return ok || status === 429;
}

export function shouldClearOtpDigits(status: number, message?: string): boolean {
  if (status === 429) return true;
  if (!message) return false;
  return /invalidat|lock|too many|expired/i.test(message);
}

export function applyOtpPaste(
  current: string[],
  index: number,
  rawText: string
): { digits: string[]; focusIndex: number } | null {
  const pasted = rawText.replace(/\D/g, "").slice(0, 6);
  if (!pasted) return null;
  const startIndex = pasted.length >= 6 ? 0 : index;
  const next = [...current];
  for (let i = 0; i < pasted.length && startIndex + i < 6; i++) {
    next[startIndex + i] = pasted[i];
  }
  return {
    digits: next,
    focusIndex: Math.min(startIndex + pasted.length, 5)
  };
}

export function OtpForm({ email }: OtpFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(
    INITIAL_OTP_COOLDOWN_SECONDS
  );
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [resendCooldown]);

  function handleDigitChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(index: number, e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const applied = applyOtpPaste(
      digits,
      index,
      e.clipboardData.getData("text")
    );
    if (!applied) return;
    setDigits(applied.digits);
    inputRefs.current[applied.focusIndex]?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const code = digits.join("");
    if (code.length < 6) {
      setError("Enter all 6 digits.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code })
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setLoading(false);

      if (!res.ok) {
        const message = data.error ?? "Verification failed.";
        setError(message);
        if (shouldClearOtpDigits(res.status, message)) {
          setDigits(Array(6).fill(""));
          inputRefs.current[0]?.focus();
        }
        return;
      }

      setSuccess(true);
      toast({
        title: "Email verified",
        description: "Redirecting you to sign in.",
        tone: "success"
      });
      redirectTimerRef.current = setTimeout(() => router.push("/login"), 1500);
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  async function handleResend() {
    if (resendCooldown > 0 || resending) return;
    setError(null);
    setResending(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setResending(false);

      if (shouldStartResendCooldown(res.status, res.ok)) {
        setResendCooldown(INITIAL_OTP_COOLDOWN_SECONDS);
      }

      if (!res.ok) {
        setError(data.error ?? "Failed to resend code.");
        return;
      }

      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();
      toast({
        title: "Code resent",
        description: `A fresh verification code was sent to ${email}.`,
        tone: "success"
      });
    } catch {
      setResending(false);
      setError("Network error while resending code.");
    }
  }

  if (success) {
    return (
      <div className="space-y-2 rounded-[var(--radius-md)] border border-success/40 bg-background p-6 text-center">
        <CheckCircle2
          size={24}
          aria-hidden="true"
          className="mx-auto text-success"
        />
        <p className="text-sm font-semibold text-success">Email verified</p>
        <p className="text-sm text-muted-foreground">
          Redirecting to sign in…
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <div className="rounded-[var(--radius-md)] border border-border bg-background p-4 text-center text-sm text-muted-foreground">
        We sent a 6-digit code to{" "}
        <strong className="font-semibold text-foreground break-all">
          {email}
        </strong>
        . It expires in 15 minutes.
      </div>

      <div
        role="group"
        aria-label="6-digit verification code"
        className="grid grid-cols-6 gap-1.5 sm:gap-2"
      >
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              inputRefs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={1}
            value={digit}
            onChange={(e) => handleDigitChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            className="tabular h-12 min-h-[48px] w-full min-w-[44px] rounded-md border border-border-strong bg-surface text-center text-base font-semibold text-foreground transition-colors duration-[var(--dur-fast)] focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background sm:text-lg"
            aria-label={`Digit ${i + 1}`}
          />
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-danger/40 bg-background px-4 py-3 text-center text-sm font-medium text-danger"
        >
          {error}
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={loading}
        className="w-full"
      >
        Verify email
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Didn&apos;t receive it?{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown > 0 || resending}
          className="tabular inline-flex min-h-[44px] cursor-pointer items-center px-1 font-semibold text-foreground underline underline-offset-4 transition-opacity hover:opacity-80 disabled:pointer-events-none disabled:opacity-50"
        >
          {resending
            ? "Sending…"
            : resendCooldown > 0
              ? `Resend in ${resendCooldown}s`
              : "Resend code"}
        </button>
      </p>
    </form>
  );
}
