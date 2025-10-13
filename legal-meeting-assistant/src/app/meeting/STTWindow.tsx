import MeetingLiveSTT from "./MeetingLiveSTT";

import { appRouter } from "~/server/api/root";
import { createContext } from "~/server/api/trpc";
import SummaryBoard from "./SummaryBoard";
import TranscriptPanel from "./TranscriptPanel";
import SuggestionBoard from "./SuggestionBoard";
import TranscriptPanel2 from "./TranscriptPanel2";

export const dynamic = "force-dynamic";

export default async function STTWindow() {
  // create a tRPC caller, query data from server directly
  const caller = appRouter.createCaller(await createContext());

  // generate a meeting id
  const meeting = await caller.transcript.upsertMeeting({
    title: "Live STT",
  });

  return (
    <>
    <h1 className="mb-4 text-4xl font-extrabold">Live STT 
      <span className="ml-4 text-lg font-normal text-gray-500">Meeting ID: {meeting.id}</span>
    </h1>
    <div className="flex space-x-4">
      <div className="w-1/2">

        {/* live STT */}
        <MeetingLiveSTT meetingId={meeting.id}>
        </MeetingLiveSTT>

        {/* record history（DB saving transcript / consent） */}
        <section className="space-y-2 mt-2">
          <TranscriptPanel meetingId={meeting.id} />
        </section>
      </div>
      <div className="w-1/2">
        <SummaryBoard meetingId={meeting.id} />

        <section className="space-y-2 mt-2">
          <TranscriptPanel2 meetingId={meeting.id} />
        </section>
      </div>

    </div>
    <div className="flex mt-4">
      <SuggestionBoard meetingId={meeting.id} />
    </div>
    </>
  );
}