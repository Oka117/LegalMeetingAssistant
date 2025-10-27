"use client";

import { useEffect, useMemo, useState } from "react";

interface NoteBoardProps {
  meetingId: string;
}

//
// UI/logic state for save operations.
// idle: nothing happening
// saving: a save to localStorage is in progress
// aved: last save succeeded (brief success indicator)
// error: last save failed (localStorage unavailable or quota exceeded)
//
type SaveStatus = "idle" | "saving" | "saved" | "error";


// NoteBoard
// A lightweight notes panel that persists content to localStorage.
// Notes are namespaced by meetingId so each meeting has its own note.

export default function NoteBoard({ meetingId }: NoteBoardProps) {
  // The editable note content
  const [note, setNote] = useState("");
  // Current save-status (drives button disabled state & feedback message)
  const [status, setStatus] = useState<SaveStatus>("idle");


  const storageKey = useMemo(() => {
    return meetingId ? `meeting-note:${meetingId}` : "meeting-note:general";
  }, [meetingId]);

  // Load previous saved notes
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setNote(saved);
      } else {
        setNote("");
      }
    } catch (error) {
      // localStorage can throw in private mode or if blocked
      console.error("Failed to load saved notes", error);
    }
  }, [storageKey]);


  const saveNote = () => {
    if (typeof window === "undefined") return;

    setStatus("saving");
    try {
      window.localStorage.setItem(storageKey, note);
      setStatus("saved");
      // Auto-clear the success state after a short delay
      setTimeout(() => setStatus("idle"), 2000);
    } catch (error) {
      // Most likely quota exceeded or storage disabled
      console.error("Failed to save notes", error);
      setStatus("error");
    }
  };

  return (
    <div className="flex w-full flex-col gap-3 rounded-lg bg-white p-4 shadow-sm">
      {/* Header: title on the left, save button on the right */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">Note Board</h2>
        <button
          onClick={saveNote}
          // Disable to prevent repeated clicks while saving
          className="flex items-center rounded-lg bg-gray-800 px-3 py-2 text-sm text-white shadow-md hover:bg-gray-900 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={status === "saving"}
        >
          {status === "saving" ? "Saving..." : "Save Notes"}
        </button>
      </div>

      {/* Main editor area */}
      <textarea
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          // If user edits again after a save or error, reset status to neutral
          if (status === "saved" || status === "error") {
            setStatus("idle");
          }
        }}
        placeholder="Write your meeting notes here..."
        className="min-h-[10rem] w-full resize-y rounded-md border border-gray-200 p-3 text-sm focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-300"
      />

      {/* Inline feedback messages (non-blocking, brief) */}
      {status === "saved" && (
        <span className="text-sm text-green-600">Notes saved locally.</span>
      )}
      {status === "error" && (
        <span className="text-sm text-red-600">
          Failed to save notes. Please try again.
        </span>
      )}
    </div>
  );
}