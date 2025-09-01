import MeetingLiveSTT from "./MeetingLiveSTT";

import { appRouter } from "~/server/api/root";
import { createContext } from "~/server/api/trpc";
import SummaryBoard from "./SummaryBoard";

export const dynamic = "force-dynamic";

export default async function STTWindow() {
  // 创建 tRPC caller，用于直接操作服务端逻辑
  const caller = appRouter.createCaller(await createContext());

  // 保证有一个 meeting，拿到它的 id
  const meeting = await caller.transcript.upsertMeeting({
    title: "Live STT",
  });

  // 取初始的 transcript 和 consents
  const initial = await caller.transcript.list({ meetingId: meeting.id });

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
          <h2 className="text-lg font-semibold">Transcript (from DB)</h2>

          <div className="rounded-lg shadow-md p-3 max-h-80 overflow-auto bg-white/80">
            {(!initial?.transcripts?.length && !initial?.consents?.length) && (
              <div className="text-sm text-gray-500">No records yet.</div>
            )}

            {initial?.transcripts?.map((line) => (
              <div key={line.id} className="text-sm">
                <span className="opacity-60 mr-2">[{line.timestampSec}s]</span>
                <span className="font-semibold mr-2">{line.speaker}:</span>
                <span>{line.text}</span>
              </div>
            ))}

            {initial?.consents?.map((c) => (
              <div key={c.id} className="text-sm text-green-700">
                <span className="opacity-60 mr-2">[{c.atSeconds}s]</span>
                <span className="font-semibold mr-2">System:</span>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="w-1/2">
        <SummaryBoard />
      </div>
      
    </div>
    </>
  );
}