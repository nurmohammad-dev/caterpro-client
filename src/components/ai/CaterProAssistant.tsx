"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  Loader2,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type TAiHydratedRecommendation = {
  packageId: string;
  name: string;
  categoryName: string;
  image: string;
  pricePerPerson: number;
  minGuests: number;
  businessName: string;
  isFeatured: boolean;
  menuItemNames: string[];
  averageRating: number;
  reviewCount: number;
  minimumOrderTotal: number;
  estimatedTotal: number | null;
  meetsMinGuests: boolean | null;
  withinBudget: boolean | null;
  reason: string;
};

type TAiRecommendResult = {
  reply: string;
  recommendations: TAiHydratedRecommendation[];
  followUpTips: string[];
  model: string;
  consideredPackages: number;
};

type TAiApiResponse = {
  success: boolean;
  message?: string;
  data: TAiRecommendResult;
};

type TChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: TAiHydratedRecommendation[];
  followUpTips?: string[];
  isError?: boolean;
};

const MAX_MESSAGE_LENGTH = 1000;

const QUICK_PROMPTS = [
  "I am organizing a birthday party for 80 guests. My budget is 40,000 BDT. What do you suggest?",
  "Need a corporate lunch catering package for 50 people.",
  "Recommend a wedding catering package with high ratings.",
];

export function CaterProAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [messages, setMessages] = useState<TChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [eventType, setEventType] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [totalBudget, setTotalBudget] = useState("");

  const [loading, setLoading] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.`,
          isError: true,
        },
      ]);
      return;
    }

    const userMsg: TChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    const payload: Record<string, string | number> = {
      message: trimmed,
    };

    if (eventType.trim()) {
      payload.eventType = eventType.trim();
    }

    const parsedGuests = Number.parseInt(guestCount, 10);
    if (Number.isInteger(parsedGuests) && parsedGuests >= 1) {
      payload.guestCount = parsedGuests;
    }

    const parsedBudget = Number(totalBudget);
    if (Number.isFinite(parsedBudget) && parsedBudget > 0) {
      payload.totalBudget = parsedBudget;
    }

    try {
      const res = await apiFetch<TAiApiResponse>("/ai/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const assistantMsg: TChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: res.data.reply,
        recommendations: res.data.recommendations || [],
        followUpTips: res.data.followUpTips || [],
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : "Could not reach CaterPro Assistant right now. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([]);
    setEventType("");
    setGuestCount("");
    setTotalBudget("");
    setInput("");
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close CaterPro Assistant" : "Open CaterPro Assistant"}
        className="fixed bottom-5 right-5 z-50 flex h-13 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {isOpen ? (
          <>
            <X className="h-5 w-5" />
            <span className="hidden sm:inline">Close</span>
          </>
        ) : (
          <>
            <Sparkles className="h-5 w-5" />
            <span>Ask AI</span>
          </>
        )}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <section
          aria-label="CaterPro Assistant"
          className="fixed bottom-20 left-3 right-3 z-50 flex max-h-[78vh] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl sm:left-auto sm:right-5 sm:h-[580px] sm:w-[420px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground/15">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold leading-tight">
                  CaterPro Assistant
                </h2>
                <p className="text-[11px] opacity-85">
                  AI recommendations from live packages
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset chat"
                  aria-label="Reset chat"
                  className="rounded-md p-1.5 opacity-85 transition hover:bg-primary-foreground/15 hover:opacity-100"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close assistant"
                className="rounded-md p-1.5 opacity-85 transition hover:bg-primary-foreground/15 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Optional Structured Preferences */}
          <div className="border-b bg-muted/30 px-3 py-2">
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Optional event details (event, guests, budget)
              </span>
              <span>{showFilters ? "Hide" : "Add"}</span>
            </button>

            {showFilters && (
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <Input
                  placeholder="Event type"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="h-8 text-xs"
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Guests"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="h-8 text-xs"
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Budget (BDT)"
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            )}
          </div>

          {/* Messages Area */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-4 pt-2">
                <div className="rounded-xl border bg-muted/30 p-3.5 text-sm">
                  <p className="font-medium">
                    Hi! Tell me about your event.
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Share your event type, guest count, budget, or food
                    preferences. I will match you with available CaterPro
                    packages and real pricing.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Try asking
                  </p>
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="w-full rounded-lg border bg-card px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-2",
                    msg.role === "user" ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                      msg.role === "user"
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : msg.isError
                          ? "flex items-start gap-2 rounded-bl-sm border border-destructive/30 bg-destructive/10 text-destructive"
                          : "rounded-bl-sm border bg-muted/40 text-foreground"
                    )}
                  >
                    {msg.isError && (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{msg.content}</span>
                  </div>

                  {/* Hydrated Package Recommendations */}
                  {msg.recommendations && msg.recommendations.length > 0 && (
                    <div className="w-full space-y-2.5">
                      {msg.recommendations.map((rec) => {
                        const hasImage = Boolean(
                          rec.image && !failedImages[rec.packageId]
                        );
                        return (
                          <div
                            key={rec.packageId}
                            className="overflow-hidden rounded-xl border bg-card shadow-xs"
                          >
                            <div className="flex gap-3 p-3">
                              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-muted">
                                {hasImage ? (
                                  <img
                                    src={rec.image}
                                    alt={rec.name}
                                    onError={() =>
                                      setFailedImages((prev) => ({
                                        ...prev,
                                        [rec.packageId]: true,
                                      }))
                                    }
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center">
                                    <UtensilsCrossed className="h-5 w-5 text-muted-foreground/50" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="truncate text-xs font-semibold">
                                    {rec.name}
                                  </p>
                                  <span className="shrink-0 text-xs font-bold text-primary">
                                    {formatCurrency(rec.pricePerPerson)}/p
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                  <Badge
                                    variant="secondary"
                                    className="px-1.5 py-0 text-[10px]"
                                  >
                                    {rec.categoryName}
                                  </Badge>
                                  <span className="inline-flex items-center gap-0.5">
                                    <Users className="h-3 w-3" />
                                    Min {rec.minGuests}
                                  </span>
                                  {rec.reviewCount > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                      {rec.averageRating.toFixed(1)}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {rec.withinBudget === true && (
                                    <Badge
                                      variant="outline"
                                      className="border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 text-[10px] text-emerald-700 dark:text-emerald-300"
                                    >
                                      Within budget
                                    </Badge>
                                  )}
                                  {rec.withinBudget === false && (
                                    <Badge
                                      variant="outline"
                                      className="border-amber-500/30 bg-amber-500/10 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300"
                                    >
                                      Above budget
                                    </Badge>
                                  )}
                                  {rec.meetsMinGuests === false && (
                                    <Badge
                                      variant="outline"
                                      className="border-amber-500/30 bg-amber-500/10 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300"
                                    >
                                      Below min guests
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-2 border-t bg-muted/20 px-3 py-2">
                              <p className="text-[11px] text-muted-foreground">
                                {rec.reason}
                              </p>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium">
                                  {rec.estimatedTotal !== null
                                    ? `Est. ${formatCurrency(rec.estimatedTotal)}`
                                    : `Min order ${formatCurrency(rec.minimumOrderTotal)}`}
                                </span>
                                <Link
                                  href={`/packages/${rec.packageId}`}
                                  onClick={() => setIsOpen(false)}
                                  className={cn(
                                    buttonVariants({ size: "sm" }),
                                    "h-7 px-2.5 text-[11px]"
                                  )}
                                >
                                  View Details
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Follow-up Tips */}
                  {msg.followUpTips && msg.followUpTips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.followUpTips.map((tip) => (
                        <button
                          key={tip}
                          type="button"
                          onClick={() => void sendMessage(tip)}
                          disabled={loading}
                          className="rounded-full border bg-background px-2.5 py-1 text-[11px] text-muted-foreground transition hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                        >
                          {tip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground w-fit">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                Analyzing available catering packages...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t bg-background p-3"
          >
            <Input
              placeholder="Ask about packages, menus, or budget..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={MAX_MESSAGE_LENGTH}
              className="flex-1 text-sm"
            />
            <Button
              type="submit"
              size="icon"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </section>
      )}
    </>
  );
}