// src/app/meeting/MeetingLiveSTT.tsx
"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "~/trpc/react";
import {
  ArrowDownIcon,
  ChevronDownIcon,
  PauseIcon,
  PlayIcon,
} from '@heroicons/react/24/solid'


// A single transcript line
type Line = { id: string; ts: number; speaker: string; text: string; system?: boolean };

// Time format [MM:SS]
function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const MERGE_DELAY = 1500; // Delay time for merging sentences

export default function MeetingLiveSTT({
  meetingId,
  children,
}: {
  meetingId: string;
  children?: ReactNode;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [running, setRunning] = useState(false);
  const [speaker, setSpeaker] = useState("Client");
  const bottomRef = useRef<HTMLDivElement>(null);

  // API call to save
  const addLine = api?.transcript?.addLine?.useMutation?.() ?? { mutateAsync: async () => {} };
  const addConsent = api?.transcript?.addConsent?.useMutation?.() ?? { mutateAsync: async () => {} };

  // Buffer (does not trigger rendering)
  const bufferText = useRef("");
  const bufferSpeaker = useRef<string | null>(null);
  const bufferTs = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Browser Speech Recognition
  const rec = useMemo(() => {
    if (typeof window === "undefined") return null;
    const R = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    return R ? new R() : null;
  }, []);

  // Store the cached text
  const flush = async () => {
    const txt = bufferText.current.trim();
    if (!txt || !bufferSpeaker.current || bufferTs.current == null) return;

    const l: Line = {
      id: crypto.randomUUID(),
      ts: bufferTs.current,
      speaker: bufferSpeaker.current,
      text: txt,
    };
    setLines((prev) => [...prev, l]);
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });

    try {
      await addLine.mutateAsync({
        meetingId,
        speaker: l.speaker,
        text: l.text,
        timestampSec: l.ts,
      });
    } catch (e) {
      console.log("addLine failed", e);
    }

    // Clear buffer
    bufferText.current = "";
    bufferSpeaker.current = null;
    bufferTs.current = null;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Schedule delayed saving
  const schedule = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, MERGE_DELAY);
  };

  useEffect(() => {
    if (!rec) return;
    rec.lang = "en-AU";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = async (e: any) => {
      const result = e.results[e.results.length - 1];
      const txt = String(result?.[0]?.transcript ?? "").trim();
      if (!txt) return;

      if (!result.isFinal) return; // Only accept final results

      const nowSec = Math.floor(performance.now() / 1000);
      const who = speaker;

      if (!bufferSpeaker.current) {
        bufferSpeaker.current = who;
        bufferText.current = txt;
        bufferTs.current = nowSec;
        schedule();
        return;
      }

      if (bufferSpeaker.current === who) {
        bufferText.current = (bufferText.current + " " + txt).trim();
        schedule();
      } else {
        await flush();
        bufferSpeaker.current = who;
        bufferText.current = txt;
        bufferTs.current = nowSec;
        schedule();
      }
    };

    rec.onend = async () => {
      await flush();
      setRunning(false);
    };

    return () => {
      try {
        rec.stop();
      } catch {}
      flush();
    };
  }, [rec, meetingId, speaker]);

  const recordConsent = async () => {
    const ts = Math.floor(performance.now() / 1000);
    await flush();

    setLines((prev) => [
      ...prev,
      { id: crypto.randomUUID(), ts, speaker: "System", text: "Client consent recorded", system: true },
    ]);
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });

    try {
      await addConsent.mutateAsync({
        meetingId,
        text: "Client consent recorded",
        atSeconds: ts,
        notedBy: "UI",
      });
    } catch (e) {
      console.log("addConsent failed", e);
    }
  };

  return (
    <section className="space-y-3">
      {/* Toolbar section */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative mr-1">

          <select
            value={speaker}
            onChange={async (e) => {
              await flush();
              setSpeaker(e.target.value);
            }}
            className="border border-gray-300 rounded-lg py-2 pl-4 pr-8 text-sm cursor-pointer hover:bg-gray-50 appearance-none focus:outline-none focus:ring-2 focus:ring-gray-300"

          >

            <option>Client</option>
            <option>Lawyer</option>
          </select>
          <ChevronDownIcon 
            className="w-4 h-4 inline-block absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500"
          />
        </div>


        <button
          className="flex items-center px-3 py-2 rounded-lg text-sm bg-gray-800 hover:bg-gray-900 text-white cursor-pointer"

          onClick={() => {
            if (!rec) return alert("This browser not support STT.");
            if (!running) {
              rec.start();
              setRunning(true);
            } else {
              rec.stop();
            }
          }}
        >
          {running ? <PauseIcon className="w-5 h-5 mr-1" /> : <PlayIcon className="w-5 h-5 mr-1" />}
          {running ? "Stop" : "Start"}
        </button>

        <button
          className="px-3 py-2 rounded-lg text-sm border border-gray-300 hover:bg-gray-50 cursor-pointer"
          onClick={recordConsent}
        >
          Consent
        </button>

        {children}
      </div>

      {/* Transcript display */}
      <div className="h-64 overflow-auto border border-gray-300 rounded-lg p-2 bg-white/80 text-sm">
        {lines.length === 0 && (
          <div className="text-gray-500">Press Start and speak...</div>
        )}
        {lines.map((l) => (
          <div key={l.id}>
            <span className="opacity-60 mr-1">[{formatTime(l.ts)}]</span>
            <b className="mr-1">{l.speaker}:</b>
            <span>{l.text}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </section>
  );
}
