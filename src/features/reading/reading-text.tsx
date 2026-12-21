"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/surfaces";
import { saveReadingProgress, startReading } from "@/lib/db/reading";
import type { ReadingTarget } from "@/types/reading";

export function ReadingText({ target, title, text, source }: {
  target: ReadingTarget;
  title: string;
  text: string;
  source: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const prose = useRef<HTMLDivElement>(null);
  const [storageError, setStorageError] = useState(false);
  const { subjectId, chapterId, topicId } = target;

  useEffect(() => {
    const element = panel.current;
    if (!element || !text.trim()) return;

    const location = { subjectId, chapterId, topicId };
    let active = true;
    let initialized = false;
    let progress = 0;
    let extent = 0;
    let savedProgress = 0;
    let writing = false;

    function restore() {
      if (!element || !initialized) return;
      extent = Math.max(0, element.scrollHeight - element.clientHeight);
      element.scrollTop = progress * extent;
    }

    function persist() {
      if (!initialized || writing || progress === savedProgress) return;
      writing = true;
      const position = progress;
      void saveReadingProgress(location, position).then(() => {
        savedProgress = position;
        writing = false;
        persist();
      }, () => {
        writing = false;
        if (active) setStorageError(true);
      });
    }

    function onScroll() {
      if (!element || !initialized) return;
      if (Math.max(0, element.scrollHeight - element.clientHeight) !== extent) {
        restore();
        return;
      }
      if (!extent || Math.abs(element.scrollTop - progress * extent) <= 1) return;
      progress = Math.min(1, Math.max(0, element.scrollTop / extent));
      persist();
    }

    const observer = new ResizeObserver(restore);
    observer.observe(element);
    if (prose.current) observer.observe(prose.current);
    element.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", persist);
    void startReading(location).then((saved) => {
      if (!active) return;
      progress = saved;
      savedProgress = saved;
      initialized = true;
      restore();
    }, () => { if (active) setStorageError(true); });

    return () => {
      active = false;
      observer.disconnect();
      element.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", persist);
      persist();
    };
  }, [subjectId, chapterId, topicId, text]);

  return (
    <Card>
      <article className="grid w-full min-w-0 gap-3">
        <h2 id="reading-title" className="wrap-anywhere">{title}</h2>
        {source && <p className="wrap-anywhere">{source}</p>}
        {text.trim() ? (
          <div ref={panel} role="region" aria-labelledby="reading-title" tabIndex={0}
            className="max-h-[clamp(16rem,56dvh,38rem)] overflow-y-auto overscroll-y-contain py-3 pr-2 [scrollbar-gutter:stable]">
            <div ref={prose} className="max-w-[74ch] wrap-anywhere whitespace-pre-wrap text-[1.0625rem] leading-[1.9] text-ink">
              {text}
            </div>
          </div>
        ) : <p>No extracted text is available for this section.</p>}
        {storageError && <p role="status">Your reading position could not be saved on this device.</p>}
      </article>
    </Card>
  );
}
