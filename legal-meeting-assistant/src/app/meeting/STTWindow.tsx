import { notFound } from "next/navigation";
import MeetingLiveSTT from "./MeetingLiveSTT";

import { appRouter } from "~/server/api/root";
import { createContext } from "~/server/api/trpc";
import SummaryBoard from "./SummaryBoard";
import TranscriptPanel from "./TranscriptPanel";
import SuggestionBoard from "./SuggestionBoard";
import TranscriptPanel2 from "./TranscriptPanel2";

export const dynamic = "force-dynamic";

interface STTWindowProps {
  meetingId?: string;
}

export default async function STTWindow({ meetingId }: STTWindowProps) {
  // create a tRPC caller, query data from server directly
  const caller = appRouter.createCaller(await createContext());

   // Fetch an existing meeting or create a new one for live STT
  const meeting = meetingId
    ? await caller.meeting.byId({ id: meetingId })
    : await caller.transcript.upsertMeeting({
        title: "Live STT",
      });

  if (!meeting) {
    notFound();
  }

  const scheduledFor = meeting.scheduledFor ? new Date(meeting.scheduledFor) : null;
  const meetingTitle = meeting.title?.trim() || "Live STT";

  return (
    <>
    <h1 className="mb-2 text-4xl font-extrabold">
        {meetingTitle}
        <span className="ml-4 text-lg font-normal text-gray-500">Meeting ID: {meeting.id}</span>
      </h1>
      {scheduledFor && (
        <p className="mb-4 text-sm text-gray-500">
          Scheduled for {scheduledFor.toLocaleString()}
          {meeting.canceled ? " · This meeting is canceled." : ""}
        </p>
      )}
      <div className="flex space-x-4">
        <div className="w-1/2">
          {/* live STT */}
          <MeetingLiveSTT meetingId={meeting.id}></MeetingLiveSTT>

       {/* record history（DB saving transcript / consent） */}
          <section className="mt-2 space-y-2">
            <TranscriptPanel meetingId={meeting.id} />
          </section>
        </div>
        <div className="w-1/2">
          <SummaryBoard meetingId={meeting.id} />

    <section className="mt-2 space-y-2">
            <TranscriptPanel2 meetingId={meeting.id} />
          </section>
        </div>
      </div>
      <div className="mt-4 flex">
        <SuggestionBoard meetingId={meeting.id} />
      </div>
    </>
  );
}