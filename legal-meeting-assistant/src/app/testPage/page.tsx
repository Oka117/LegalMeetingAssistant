import MainLayout from "../_components/mainLayout";
import { auth } from "~/server/auth";
import { signIn, signOut, useSession } from "next-auth/react";
export default async function TestPage() {
    // const session = await auth();
    const { data: session, status } = useSession();
  return (
    <MainLayout user={session?.user}>
      <div className="rounded-lg bg-gray-300 p-6 text-black shadow-sm">
        <h1 className="text-2xl font-bold">Test Page</h1>
        <p className="mt-2 text-gray-700">This page is a test page for check mainLayout.</p>

        {status !== "authenticated" ? (
          <button onClick={() => signIn("microsoft-entra-id")} className="mt-4 btn">
            Sign in with Microsoft
          </button>
        ) : (
          <div className="mt-4 space-x-2">
            <span>Signed in as {session.user?.email}</span>
            <button onClick={() => signOut()} className="btn btn-red">Sign out</button>
          </div>
        )}
      </div>
    </MainLayout>
  );
}