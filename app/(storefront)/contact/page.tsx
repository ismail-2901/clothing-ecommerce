"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { storeConfig } from "@/config/store";

type FormValues = {
  name: string;
  email: string;
  message: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

function validateContactForm(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.name.trim()) {
    errors.name = "Please enter your full name.";
  } else if (values.name.trim().length > 100) {
    errors.name = "Name must be 100 characters or fewer.";
  }

  const emailTrimmed = values.email.trim();
  if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
    errors.email = "Please enter a valid email address.";
  }

  const messageTrimmed = values.message.trim();
  if (messageTrimmed.length < 10) {
    errors.message = "Please enter at least 10 characters so our team can assist.";
  } else if (messageTrimmed.length > 5000) {
    errors.message = "Message must be 5,000 characters or fewer.";
  }

  return errors;
}

export default function ContactPage() {
  const { toast } = useToast();
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState<FormValues>({
    name: "",
    email: "",
    message: ""
  });

  function updateField<K extends keyof FormValues>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (serverError) {
      setServerError(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateContactForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setStatus("loading");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim()
        })
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        const msg =
          data?.error ?? "Unable to send your message. Please try again.";
        setServerError(msg);
        setStatus("idle");
        toast({
          title: "Message could not be sent",
          description: msg,
          tone: "danger"
        });
        return;
      }

      setStatus("success");
      toast({
        title: "Message sent",
        description: "Our client services team will reply within 24 hours.",
        tone: "success"
      });
    } catch {
      const msg = "Network error while sending your message. Please try again.";
      setServerError(msg);
      setStatus("idle");
      toast({
        title: "Network error",
        description: msg,
        tone: "danger"
      });
    }
  }

  return (
    <div className="container-shell max-w-5xl space-y-10 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Contact" }]}
          className="text-xs"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Client Services
        </p>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          Customer Support
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Questions on sizing, fabric care, delivery, or an existing order? Send us a note
          and our Dhaka studio team will respond within 24 hours.
        </p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <aside aria-label="Contact details" className="space-y-5">
          <div className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6">
            <h2 className="font-display text-[1.75rem] font-normal leading-tight text-foreground">
              Direct Channels
            </h2>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <Mail size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-foreground">Email</p>
                  <p className="mt-0.5 text-muted-foreground">
                    <a
                      href={`mailto:${storeConfig.contact.email}`}
                      className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-foreground"
                    >
                      {storeConfig.contact.email}
                    </a>
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <Phone size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-foreground">Phone</p>
                  <p className="tabular mt-0.5 text-muted-foreground">
                    <a
                      href={`tel:${storeConfig.contact.phone}`}
                      className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-foreground"
                    >
                      {storeConfig.contact.phone}
                    </a>
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <MapPin size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-foreground">Studio Address</p>
                  <p className="mt-1 text-muted-foreground">
                    {storeConfig.contact.address}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <Clock size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-foreground">Support Hours</p>
                  <p className="mt-1 text-muted-foreground">
                    Sunday – Thursday, 9:00 AM – 6:00 PM (BST)
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
            <Link
              href="/track"
              className="inline-flex min-h-[44px] items-center font-medium text-foreground underline underline-offset-4 hover:text-accent"
            >
              Track an order
            </Link>
            <span aria-hidden="true" className="flex items-center text-muted-foreground">
              ·
            </span>
            <Link
              href="/faq"
              className="inline-flex min-h-[44px] items-center font-medium text-foreground underline underline-offset-4 hover:text-accent"
            >
              Read FAQ
            </Link>
          </div>
        </aside>

        {status === "success" ? (
          <section
            aria-label="Contact confirmation"
            className="flex flex-col items-center justify-center gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-10 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-success">
              <CheckCircle2 size={24} aria-hidden="true" />
            </div>
            <h2 className="font-display text-[1.75rem] font-normal leading-tight text-foreground">
              Message sent
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Thank you for contacting Elaris. Our team will review your inquiry and
              respond within 24 hours.
            </p>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setStatus("idle");
                setForm({ name: "", email: "", message: "" });
              }}
            >
              Send another message
            </Button>
          </section>
        ) : (
          <form
            noValidate
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8"
          >
            <div className="space-y-1 border-b border-border pb-4">
              <h2 className="font-display text-[1.75rem] font-normal leading-tight text-foreground">
                Send a Message
              </h2>
              <p className="text-xs text-muted-foreground">
                All fields are required so we can reply accurately.
              </p>
            </div>

            <Input
              id="contact-name"
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Aisha Rahman"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              error={fieldErrors.name}
            />

            <Input
              id="contact-email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="your.name@email.com"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              error={fieldErrors.email}
            />

            <Textarea
              id="contact-message"
              label="Message"
              placeholder="Describe your question, sizing inquiry, or order reference…"
              hint="Minimum 10 characters"
              value={form.message}
              onChange={(e) => updateField("message", e.target.value)}
              error={fieldErrors.message}
            />

            {serverError && (
              <p
                role="alert"
                className="rounded-[var(--radius-md)] border border-danger/40 bg-background px-4 py-3 text-sm font-medium text-danger"
              >
                {serverError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={status === "loading"}
              className="w-full sm:w-auto"
            >
              {status === "loading" ? "Sending…" : "Send message"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
