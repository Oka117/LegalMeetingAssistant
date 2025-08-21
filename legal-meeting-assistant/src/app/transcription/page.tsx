import MainLayout from "../_components/mainLayout";
import { auth } from "~/server/auth";
export default async function Transcription() {
    const session = await auth();
  return (
    <MainLayout user={session?.user}>
      <div className="rounded-lg bg-gray-300 p-6 text-black shadow-sm">
        <h1 className="text-2xl font-bold">Transcription</h1>
        <p className="mt-2 text-gray-700">This page is for transcribing speech to text.</p>
      </div>
    </MainLayout>
  );
}