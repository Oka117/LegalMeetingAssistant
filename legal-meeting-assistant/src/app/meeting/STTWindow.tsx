import MeetingLiveSTT from "./MeetingLiveSTT";

import { appRouter } from "~/server/api/root";
import { createContext } from "~/server/api/trpc";
import SummaryBoard from "./SummaryBoard";
import TranscriptPanel from "./TranscriptPanel";

export const dynamic = "force-dynamic";

export default async function STTWindow() {
  // 创建 tRPC caller，用于直接操作服务端逻辑
  const caller = appRouter.createCaller(await createContext());

  // 保证有一个 meeting，拿到它的 id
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

        {/* 工具栏：实时 STT */}
        <MeetingLiveSTT meetingId={meeting.id}>
        </MeetingLiveSTT>

        {/* 历史记录（DB 里存的 transcript / consent） */}
        <section className="space-y-2 mt-2">
          <TranscriptPanel meetingId={meeting.id} />
        </section>
      </div>
      <div className="w-1/2">
        <SummaryBoard />
      </div>
      
    </div>
    </>
  );
}