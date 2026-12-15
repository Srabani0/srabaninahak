"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, m } from "framer-motion";
import { RotateCcw, Send } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { toast, Toaster } from "sonner";

import { submitContactAction } from "@/app/(public)/contact/actions";
import { useMotionEnabled } from "@/components/animations/experience-provider";
import { MotionScope } from "@/components/animations/motion-scope";
import { Magnetic } from "@/components/animations/magnetic";
import { SocialIcon } from "@/components/layout/social-icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { cn, whatsappLink } from "@/lib/utils";
import { contactSchema, type ContactData, type ContactInput } from "@/lib/validations/contact";

import { Turnstile, type TurnstileHandle } from "./turnstile";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const MESSAGE_MAX = 5000;

const textareaClass =
  "w-full rounded-xl border-2 border-line bg-surface px-4 py-3 text-[15px] leading-relaxed text-fg outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 hover:border-fg/40 focus-visible:border-fg focus-visible:shadow-[3px_3px_0_0_var(--accent)] aria-[invalid=true]:border-[#d93a1f]";

const empty: ContactInput = { name: "", email: "", subject: "", message: "", preferWhatsapp: false, phone: "", website: "", startedAt: 0 };

interface Success {
  firstName: string;
  whatsapp: boolean;
}

export function ContactForm({ ownerWhatsapp, ownerWhatsappMessage }: { ownerWhatsapp: string; ownerWhatsappMessage: string }) {
  const motionOn = useMotionEnabled();
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Success | null>(null);
  const [flying, setFlying] = useState(false);
  const [token, setToken] = useState<string | undefined>();
  const turnstile = useRef<TurnstileHandle>(null);
  const errorId = useId();
  const successHeading = useRef<HTMLHeadingElement>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ContactInput, unknown, ContactData>({ resolver: zodResolver(contactSchema), defaultValues: empty, mode: "onTouched" });

  // Timestamp set after hydration — used server-side to drop instant (bot) submissions.
  useEffect(() => setValue("startedAt", Date.now()), [setValue, success]);

  const preferWhatsapp = useWatch({ control, name: "preferWhatsapp" });
  const message = useWatch({ control, name: "message" }) ?? "";

  useEffect(() => {
    if (success) successHeading.current?.focus();
  }, [success]);

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    if (TURNSTILE_SITE_KEY && !token) {
      setServerError("Please complete the quick “I'm human” check above the button.");
      return;
    }
    startTransition(async () => {
      const result = await submitContactAction({ ...values, turnstileToken: token });
      if (!result.ok) {
        for (const [field, msg] of Object.entries(result.fieldErrors ?? {})) setError(field as keyof ContactInput, { message: msg }, { shouldFocus: true });
        setServerError(result.error);
        turnstile.current?.reset();
        return;
      }
      if (motionOn) {
        setFlying(true);
        await new Promise((r) => setTimeout(r, 1300));
        setFlying(false);
      }
      toast.success(`Message sent. Thanks, ${result.firstName}!`);
      setSuccess({ firstName: result.firstName, whatsapp: result.whatsapp });
      reset(empty);
      turnstile.current?.reset();
    });
  });

  const field = (name: "name" | "email" | "subject" | "phone") => ({
    id: `contact-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
    ...register(name),
  });

  return (
    <MotionScope>
      <div className="relative">
        <Toaster position="top-center" />
        <AnimatePresence mode="wait" initial={false}>
          {success ? (
            <m.div
              key="sent"
              initial={motionOn ? { opacity: 0, y: 24, rotate: -1.5 } : false}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 22 }}
              className="relative overflow-hidden rounded-[2rem] border-2 border-fg bg-surface p-8 text-center shadow-ink sm:p-12"
            >
              <SentStamp />
              <h2 ref={successHeading} tabIndex={-1} className="mt-6 text-3xl font-bold outline-none sm:text-4xl">
                Sent! Thanks, {success.firstName}.
              </h2>
              <p role="status" className="mx-auto mt-3 max-w-md text-muted">
                Your message is in my inbox. A confirmation is on its way to your email, and I&apos;ll reply
                {success.whatsapp ? " on WhatsApp" : ""} within two working days.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={() => setSuccess(null)}>
                  <RotateCcw aria-hidden /> Send another
                </Button>
                {success.whatsapp && ownerWhatsapp && (
                  <a href={whatsappLink(ownerWhatsapp, ownerWhatsappMessage)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ink" })}>
                    <SocialIcon platform="whatsapp" className="size-4" /> Say hi on WhatsApp now
                  </a>
                )}
              </div>
            </m.div>
          ) : (
            <m.form
              key="form"
              onSubmit={onSubmit}
              noValidate
              exit={motionOn ? { opacity: 0, scale: 0.97 } : undefined}
              aria-describedby={serverError ? errorId : undefined}
              className="relative rounded-[2rem] border-2 border-fg bg-surface p-6 shadow-ink sm:p-10"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="contact-name">Your name</Label>
                  <Input autoComplete="name" placeholder="Ada Lovelace" {...field("name")} />
                  <FieldError id="contact-name-error" message={errors.name?.message} />
                </div>
                <div>
                  <Label htmlFor="contact-email">Email</Label>
                  <Input type="email" autoComplete="email" inputMode="email" placeholder="you@yourmail.com" {...field("email")} />
                  <FieldError id="contact-email-error" message={errors.email?.message} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="contact-subject">
                    Subject <span className="font-normal text-muted">(optional)</span>
                  </Label>
                  <Input placeholder="Internship, freelance project, collaboration…" {...field("subject")} />
                  <FieldError id="contact-subject-error" message={errors.subject?.message} />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="contact-message">Message</Label>
                    <span className={cn("font-mono text-xs", message.length > MESSAGE_MAX ? "text-[#b3301a]" : "text-muted")} aria-hidden>
                      {message.length}/{MESSAGE_MAX}
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    rows={6}
                    placeholder="Tell me about the idea, the role or the rough sketch…"
                    aria-invalid={errors.message ? true : undefined}
                    aria-describedby={errors.message ? "contact-message-error" : undefined}
                    className={textareaClass}
                    {...register("message")}
                  />
                  <FieldError id="contact-message-error" message={errors.message?.message} />
                </div>

                {/* Prefer WhatsApp? */}
                <div className="sm:col-span-2">
                  <Controller
                    control={control}
                    name="preferWhatsapp"
                    render={({ field: f }) => (
                      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-dashed border-line p-4 transition-colors hover:border-fg/50 has-[:checked]:border-solid has-[:checked]:border-[#25D366] has-[:checked]:bg-[#25D366]/10">
                        <input
                          type="checkbox"
                          checked={Boolean(f.value)}
                          onChange={(e) => {
                            f.onChange(e.target.checked);
                            if (!e.target.checked) setValue("phone", "", { shouldValidate: false });
                          }}
                          className="mt-1 size-4 accent-[#25D366]"
                        />
                        <span>
                          <span className="flex items-center gap-2 font-semibold">
                            <SocialIcon platform="whatsapp" className="size-4" /> Prefer WhatsApp?
                          </span>
                          <span className="block text-sm text-muted">I&apos;ll reply there instead of email.</span>
                        </span>
                      </label>
                    )}
                  />
                  <AnimatePresence initial={false}>
                    {preferWhatsapp && (
                      <m.div
                        initial={motionOn ? { height: 0, opacity: 0 } : false}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={motionOn ? { height: 0, opacity: 0 } : undefined}
                        className="overflow-hidden"
                      >
                        <div className="pt-4">
                          <Label htmlFor="contact-phone">WhatsApp number</Label>
                          <Input type="tel" autoComplete="tel" inputMode="tel" placeholder="+91 98765 43210" {...field("phone")} />
                          <FieldError id="contact-phone-error" message={errors.phone?.message} />
                        </div>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Honeypot: off-screen, skipped by keyboard and screen readers, irresistible to bots. */}
              <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                <label htmlFor="contact-website">Website</label>
                <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
              </div>

              {TURNSTILE_SITE_KEY && (
                <div className="mt-6">
                  <Turnstile ref={turnstile} siteKey={TURNSTILE_SITE_KEY} onToken={setToken} />
                </div>
              )}

              {serverError && (
                <p id={errorId} role="alert" className="mt-6 rounded-xl border-2 border-[#d93a1f] bg-[#d93a1f]/10 px-4 py-3 text-sm font-medium text-[#8f2613] dark:text-[#ff8a73]">
                  {serverError}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-xs text-xs text-muted">Your details are only used to reply to you — never shared, never added to a list.</p>
                <Magnetic>
                  <Button type="submit" size="lg" loading={pending && !flying} data-cursor="Send" className="group">
                    {!(pending && !flying) && <Send className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />}
                    {pending ? "Sending…" : "Send message"}
                  </Button>
                </Magnetic>
              </div>
            </m.form>
          )}
        </AnimatePresence>

        <AnimatePresence>{flying && <PaperPlane key="plane" />}</AnimatePresence>
      </div>
    </MotionScope>
  );
}

/**
 * The paper plane: folds out of the form, loops once and flies off the page, leaving a dashed
 * pencil trail that draws itself. Purely decorative (aria-hidden); skipped when motion is off.
 */
function PaperPlane() {
  const motionRef = useRef<SVGElement>(null);
  useLayoutEffect(() => {
    (motionRef.current as SVGAnimationElement | null)?.beginElement?.();
  }, []);
  const trail = "M60 330 C 180 300, 220 160, 330 170 S 470 300, 520 200 S 640 40, 820 -40";
  return (
    <m.svg
      aria-hidden
      viewBox="0 0 760 360"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
    >
      <m.path
        d={trail}
        fill="none"
        stroke="var(--fg)"
        strokeWidth={2}
        strokeDasharray="6 9"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0.7 }}
        animate={{ pathLength: 1, opacity: [0.7, 0.7, 0] }}
        transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1] }}
      />
      <g>
        {/* SMIL follows the exact SVG path in user units in every browser; started on mount. */}
        <animateMotion ref={motionRef} begin="indefinite" dur="1.2s" fill="freeze" path={trail} rotate="auto" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.65 0 0.35 1" />
        {/* A folded plane, drawn pointing right (+x) so rotate="auto" aligns it with the path. */}
        <m.g initial={{ scale: 0.6 }} animate={{ scale: [0.6, 1.2, 0.85] }} transition={{ duration: 1.2 }}>
          <g transform="translate(-26 -16)">
            <path d="M0 16 L52 0 L18 22 Z" fill="var(--accent)" stroke="var(--fg)" strokeWidth={2} strokeLinejoin="round" />
            <path d="M18 22 L52 0 L24 32 Z" fill="var(--surface)" stroke="var(--fg)" strokeWidth={2} strokeLinejoin="round" />
            <path d="M18 22 L22 30" stroke="var(--fg)" strokeWidth={2} strokeLinecap="round" />
          </g>
        </m.g>
      </g>
    </m.svg>
  );
}

/** Hand-drawn "SENT" stamp with a tick that draws itself. */
function SentStamp() {
  const motionOn = useMotionEnabled();
  return (
    <svg viewBox="0 0 120 120" className="mx-auto size-28" aria-hidden>
      <m.circle
        cx="60"
        cy="60"
        r="50"
        fill="none"
        stroke="var(--accent)"
        strokeWidth={5}
        strokeLinecap="round"
        initial={motionOn ? { pathLength: 0, rotate: -90 } : false}
        animate={{ pathLength: 1, rotate: -90 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        style={{ originX: "60px", originY: "60px" }}
      />
      <m.path
        d="M36 62 L53 78 L86 42"
        fill="none"
        stroke="var(--fg)"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={motionOn ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.45, duration: 0.45, ease: "easeOut" }}
      />
    </svg>
  );
}
