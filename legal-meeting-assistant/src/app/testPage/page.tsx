import MainLayout from "../_components/mainLayout";
import { auth } from "~/server/auth";
export default async function TestPage() {
    const session = await auth();
  return (
    <MainLayout user={session?.user}>
      <div className="rounded-lg bg-gray-300 p-6 text-black shadow-sm">
        <h1 className="text-2xl font-bold">Test Page</h1>
        <p className="mt-2 text-gray-700">This page is a test page for check mainLayout.</p>
      </div>
    </MainLayout>
  );
}