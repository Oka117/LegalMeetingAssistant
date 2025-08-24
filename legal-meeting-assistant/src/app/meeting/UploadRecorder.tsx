"use client";

import { useRef, useState } from "react";

type Props = {
  meetingId: string; // kept for future use if you want to tie the upload to a meeting
};

export default function UploadRecorder({ meetingId }: Props) {
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);

  async function start() {
    // guard: avoid double-start
    if (recording || busy) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // prefer webm; some browsers only support default mimeType, so keep it simple
      const rec = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];

      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      rec.onstop = async () => {
        // build a single blob
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        chunksRef.current = [];

        const form = new FormData();
        // include meetingId in filename to help during debugging (optional)
        form.append("file", blob, `recording-${meetingId}.webm`);

        setBusy(true);
        try {
          const res = await fetch("/api/stt/whisper", { method: "POST", body: form });
          if (!res.ok) {
            // try to read server message, fallback to status text
            let msg = `HTTP ${res.status}`;
            try {
              const text = await res.text();
              if (text) msg += ` — ${text}`;
            } catch {
              // ignore
            }
            throw new Error(msg);
          }
          const data = (await res.json()) as { text: string; mock?: boolean };
          console.log("[whisper] text:", data.text);
          if (data?.mock) {
            alert("Transcription created in mock mode.");
          }
        } catch (err: any) {
          console.error(err);
          alert(err?.message || "Upload failed");
        } finally {
          setBusy(false);
        }

        // always stop microphone tracks to release the device light
        stream.getTracks().forEach((t) => t.stop());
      };

      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch (err: any) {
      // common: permission denied or no input device
      console.error(err);
      alert(err?.message || "Microphone is not available");
    }
  }

  function stop() {
    if (!recording) return;
    try {
      recRef.current?.stop();
    } finally {
      setRecording(false);
    }
  }

  const handleClick = recording ? stop : start;

  return (
    <div className="flex items-center gap-2">
      <button
        className="px-3 py-1 rounded bg-black text-white disabled:opacity-50"
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
        aria-label={recording ? "Stop Upload Recorder" : "Start Upload Recorder"}
        title={recording ? "Stop and upload" : "Start recording"}
      >
        {recording ? "Stop Upload Recorder" : "Start Upload Recorder"}
      </button>
      {busy && <span className="text-sm text-gray-500">Uploading…</span>}
    </div>
  );
}
