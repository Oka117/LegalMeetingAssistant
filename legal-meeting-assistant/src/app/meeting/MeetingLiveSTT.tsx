"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "~/trpc/react";
import {
  ChevronDownIcon,
  PauseIcon,
  PlayIcon,
  StopIcon
} from '@heroicons/react/24/solid'

// A single transcript line
type Line = { id: string; ts: number; speaker: string; text: string; system?: boolean };

// Recording line
type Recording = { id: string; ts: number; url: string };

// Time format [MM:SS]
function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const MERGE_DELAY = 1500; // Delay time for merging sentences
const DEFAULT_SPEAKER = "Speaker01";

export default function MeetingLiveSTT({
  meetingId,
  children,
}: {
  meetingId: string;
  children?: ReactNode;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [running, setRunning] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<Recording[]>([]);

  const bottomRef = useRef<HTMLDivElement>(null);

  // API calls
  const addLine = api?.transcript?.addLine?.useMutation?.() ?? { mutateAsync: async () => {} };
  const addConsent = api?.transcript?.addConsent?.useMutation?.() ?? { mutateAsync: async () => {} };

  // Buffer (does not trigger rendering)
  const bufferText = useRef("");
  const bufferSpeaker = useRef<string | null>(null);
  const bufferTs = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runningRef = useRef(running);
  const autoStartAttempted = useRef(false);

  // Recorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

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
      const who = DEFAULT_SPEAKER;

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

      // if still running, keep listening
      if (runningRef.current) {
        console.log("Keep running")
        rec.start();
      }
    };

    return () => {
      try {
        rec.stop();
      } catch {}
      flush();
    };
  }, [rec, meetingId]);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  // const recordConsent = async () => {
  //   const ts = Math.floor(performance.now() / 1000);
  //   await flush();

  //   setLines((prev) => [
  //     ...prev,
  //     { id: crypto.randomUUID(), ts, speaker: "System", text: "Client consent recorded", system: true },
  //   ]);
  //   bottomRef.current?.scrollIntoView({ behavior: "smooth" });

  //   try {
  //     await addConsent.mutateAsync({
  //       meetingId,
  //       text: "Client consent recorded",
  //       atSeconds: ts,
  //       notedBy: "UI",
  //     });
  //   } catch (e) {
  //     console.log("addConsent failed", e);
  //   }
  // };

  // ---- Recording meeting audio control ----
  /**
   * Upload meeting audio to server, and transfer to transcript
   * @param blob meeting audio
   */
  const uploadAudio = async (blob: Blob) => {
    const formData = new FormData();
    formData.append("file", blob, `meeting_${meetingId}.webm`);

    try {
      const response = await fetch("/api/meeting/upload/audio/" + meetingId, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      console.log("Upload response:", data);
    } catch (err) {
      console.error("Failed to upload audio", err);
    }
  };


  const startRecording = async () => {
    try {
      // Get system voices
      const systemStream = await navigator.mediaDevices.getDisplayMedia({
        audio: true,
        video: false
      });
      // Get microphone voices
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Merge both
      const stream = new MediaStream([
        ...systemStream.getAudioTracks(),
        ...micStream.getAudioTracks(),
      ]);

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        console.log("data available", e.data.size);
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      // When stop recording, create a blob from the chunks
      // Upload the blob to server
      recorder.onstop = () => {
        console.log("stop recording", chunksRef.current.length);
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const ts = Math.floor(performance.now() / 1000);
        setRunning(false);
        setRecordings((prev) => [
          ...prev,
          { id: crypto.randomUUID(), ts, url }
        ]);
        uploadAudio(blob);
      };

      // Every 3s, send the audio chunk to server
      // call recorder.ondataavailable
      const timeslice = 3000;
      recorder.start(timeslice);
    } catch (err) {
      console.error("Failed to start recording", err);
      stopRecording();
    }
  };

  const stopRecording = () => {
    console.log("stop recording");
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
  };

  const emitLifecycleEvent = (type: "meeting-stt-started" | "meeting-stt-stopped") => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent(type, {
        detail: { meetingId },
      }),
    );
  };

  useEffect(() => {
    if (!rec) {
      setRecError("This browser does not support speech recognition.");
      return;
    }
    if (autoStartAttempted.current) return;
    autoStartAttempted.current = true;

    try {
      rec.start();
      startRecording();
      setRunning(true);
      runningRef.current = false;
      emitLifecycleEvent("meeting-stt-stopped");
      runningRef.current = true;
      emitLifecycleEvent("meeting-stt-started");
      setRecError(null);
    } catch (error) {
      console.error("Failed to start recognition", error);
      setRecError("Failed to start speech recognition.");
    }
  }, [rec]);

  const stopAll = async () => {
    await flush();
    setRunning(false);
    runningRef.current = false;
    emitLifecycleEvent("meeting-stt-stopped");
    
    try {
      rec?.stop();
    } catch (error) {
      console.error("Failed to stop recognition", error);
    }
    stopRecording();
  };
  // ---- Recording control ----

  return (
    <section className="space-y-3">
      {/* Toolbar section */}
      <div className="flex items-center gap-2 flex-wrap">
        

        <button
          className="flex rounded-lg shadow-md items-center px-3 py-2 text-sm bg-gray-800 hover:bg-gray-900 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => {
            // if (!rec) return alert("This browser not support STT.");
            // if (!running) {
            //   rec.start();
            //   startRecording();
            //   setRunning(true);
            // } else {
            //   rec.stop();
            //   stopRecording();
            // }
            void stopAll();
          }}
          disabled={!running}
        >
          {/* {running ? <PauseIcon className="w-5 h-5 mr-1" /> : <PlayIcon className="w-5 h-5 mr-1" />}
          {running ? "Stop" : "Start"}
        </button>

        <button
          className="px-3 py-2 rounded-lg shadow-md text-sm  hover:bg-gray-50 cursor-pointer"
          onClick={recordConsent}
        >
          Consent */}
          <StopIcon className="w-5 h-5 mr-1" />
          Stop
        </button>

        {children}
      </div>

      {/* Transcript display */}
      <div className="h-64 overflow-auto rounded-lg shadow-md p-2 bg-white/80 text-sm">
        {/* {lines.length === 0 && (
          <div className="text-gray-500">Press Start and speak...</div> */}
        {recError && <div className="text-red-500">{recError}</div>}
        {!recError && lines.length === 0 && running && (
          <div className="text-gray-500">Listening...</div>
        )}
        {!recError && lines.length === 0 && !running && (
          <div className="text-gray-500">Transcription stopped.</div>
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

      {/* Recording display */}
      {recordings.length > 0 && (
        <div className="mt-4">
          <h2 className="text-lg font-semibold">Recordings</h2>
          {recordings.map(r => (
            <div key={r.id} className="flex items-center space-x-2">
              <span className="opacity-60">[{formatTime(r.ts)}]</span>
              <audio controls src={r.url} className="flex-1" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
