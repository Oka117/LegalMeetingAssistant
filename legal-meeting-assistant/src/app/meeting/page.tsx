import MainLayout from "../_components/mainLayout";
import { auth } from "~/server/auth";

export const dynamic = "force-dynamic";

import STTWindow from "./STTWindow";


export default async function STT() {
    const session = await auth();
  return (
    <MainLayout user={session?.user}>
      <div className="rounded-lg bg-gray-100 p-6 text-black shadow-sm">
        <STTWindow />
      </div>
    </MainLayout>
  );
}