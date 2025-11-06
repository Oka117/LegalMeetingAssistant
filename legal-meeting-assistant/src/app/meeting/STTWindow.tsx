import { redirect } from "next/navigation";
import MeetingLiveSTT from "./MeetingLiveSTT";

import { appRouter } from "~/server/api/root";
import { createContext } from "~/server/api/trpc";
import SummaryBoard from "./SummaryBoard";
import TranscriptPanel from "./TranscriptPanel";
import SuggestionBoard from "./SuggestionBoard";
import TranscriptPanel2 from "./TranscriptPanel2";
import NoteBoard from "./NoteBoard";

export const dynamic = "force-dynamic";

interface STTWindowProps {
  meetingId?: string;
}
const pad = (value: number) => value.toString().padStart(2, "0");

const formatDateTimeDisplay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;

export default async function STTWindow({ meetingId }: STTWindowProps) {
  // create a tRPC caller, query data from server directly
  const caller = appRouter.createCaller(await createContext());
  // navigation loads the closest scheduled meeting instead of creating a new one, 
  // redirecting to the calendar if none exist.
  type MeetingResult = Awaited<ReturnType<typeof caller.meeting.byId>>;
  let meeting: MeetingResult | null = null;

  if (meetingId) {
    try {
      meeting = await caller.meeting.byId({ id: meetingId });
    } catch (error) {
      redirect("/calendar");
    }
  } else {
    const meetings = await caller.meeting.list();

    const now = Date.now();
    meeting = meetings.reduce<typeof meetings[number] | null>((closest, current) => {
      if (!current.scheduledFor) return closest;
      if (current.canceled) return closest;

      const scheduledTime = new Date(current.scheduledFor).getTime();
      const diff = Math.abs(scheduledTime - now);

      if (!closest) {
        return current;
      }

      const closestTime = new Date(closest.scheduledFor).getTime();
      const closestDiff = Math.abs(closestTime - now);

      return diff < closestDiff ? current : closest;
    }, null);
  }

  if (!meeting) {
    redirect("/calendar");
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
          Scheduled for {formatDateTimeDisplay(scheduledFor)}
          {meeting.canceled ? " · This meeting is canceled." : ""}
        </p>
      )}
      <div className="flex flex-col gap-6">
        <div className="grid gap-6 lg:grid-cols-1">
          <div className="rounded-lg bg-white p-4 shadow-sm">
            {/* live STT */}
            <MeetingLiveSTT meetingId={meeting.id} />
          </div>

          {/* <div className="rounded-lg bg-white p-4 shadow-sm">
            record history（DB saving transcript / consent）
            <TranscriptPanel meetingId={meeting.id} />
            Panel 2
    <section className="rounded-lg bg-white p-4 shadow-sm">
            <TranscriptPanel2 meetingId={meeting.id} />
          </section>
          </div> */}
        </div>
        
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <NoteBoard meetingId={meeting.id} />
        </div>
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <SuggestionBoard meetingId={meeting.id} />
        </div>
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <TranscriptPanel meetingId={meeting.id} />
        </div>
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <TranscriptPanel2 meetingId={meeting.id} />
        </div>
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <SummaryBoard meetingId={meeting.id} />
        </div>
      </div>
      {/* <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="rounded-lg bg-white p-4 shadow-sm">
            
            <MeetingLiveSTT meetingId={meeting.id}></MeetingLiveSTT>
          </div>
          
          <section className="rounded-lg bg-white p-4 shadow-sm">
            <TranscriptPanel meetingId={meeting.id} />
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <SummaryBoard meetingId={meeting.id} />
      
        </div> 
      </div> */}
      
      {/* <div className="mt-6 flex flex-col gap-6">
        <NoteBoard meetingId={meeting.id} />
        <SuggestionBoard meetingId={meeting.id} />
      </div> */}
    </>
  );
}