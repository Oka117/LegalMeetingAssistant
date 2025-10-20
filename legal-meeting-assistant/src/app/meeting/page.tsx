import MainLayout from "../_components/mainLayout";
import { auth } from "~/server/auth";

export const dynamic = "force-dynamic";

import STTWindow from "./STTWindow";


type MeetingPageSearchParams = {
  meetingId?: string | string[];
};

type MeetingPageProps = {
  searchParams?: MeetingPageSearchParams;
};

export default async function STT({ searchParams }: MeetingPageProps) {
  const session = await auth();
  const resolvedParams = await searchParams;
  const meetingIdParam = resolvedParams?.meetingId;
  const meetingId = Array.isArray(meetingIdParam) ? meetingIdParam[0] : meetingIdParam;
  return (
    <MainLayout user={session?.user}>
      <div className="rounded-lg bg-gray-100 p-6 text-black shadow-sm">
        <STTWindow meetingId={meetingId} />
      </div>
    </MainLayout>
  );
}