"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { loadProgress, saveProgress } from "@/lib/progress";

interface CompleteAndNextButtonProps {
  currentSlug: string;
  nextSlug: string;
  nextNumber: number;
  nextTitle: string;
}

export function CompleteAndNextButton({
  currentSlug,
  nextSlug,
  nextNumber,
  nextTitle,
}: CompleteAndNextButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    const cur = loadProgress();
    if (!cur.completedSlugs.includes(currentSlug)) {
      saveProgress({
        ...cur,
        completedSlugs: [...cur.completedSlugs, currentSlug],
      });
    }
    router.push(`/chapters/${nextSlug}`);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="brutal-btn group flex flex-col items-end text-right rounded-lg bg-[#5eead4] p-4 text-slate-950"
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Complete &amp; Next Chapter</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
      <span className="mt-1 font-serif font-bold text-sm">
        {nextNumber}. {nextTitle}
      </span>
    </button>
  );
}

