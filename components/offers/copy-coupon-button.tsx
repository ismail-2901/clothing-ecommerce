"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export function CopyCouponButton({
  code,
  className
}: {
  code: string;
  className?: string;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (
      typeof navigator === "undefined" ||
      typeof navigator.clipboard?.writeText !== "function"
    ) {
      setCopied(false);
      toast({
        title: "Could not copy code",
        description: `Please copy ${code} manually at checkout.`,
        tone: "danger"
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast({
        title: "Promo code copied",
        description: `${code} is ready to apply at checkout.`,
        tone: "success"
      });
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      toast({
        title: "Could not copy code",
        description: `Please copy ${code} manually at checkout.`,
        tone: "danger"
      });
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="md"
      onClick={() => void handleCopy()}
      className={cn("shrink-0", className)}
    >
      {copied ? (
        <>
          <Check size={15} aria-hidden="true" className="text-success" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy size={15} aria-hidden="true" />
          <span>Copy code</span>
        </>
      )}
      <span className="sr-only"> {code}</span>
    </Button>
  );
}
