import Link from "next/link";
import MainLayout from "../_components/mainLayout";
import { LatestPost } from "~/app/_components/post";
import { auth } from "~/server/auth";
import { api, HydrateClient } from "~/trpc/server";

import CalendarBox from "../_components/calendar";

export default async function CalendarPage() {
  const session = await auth();
  return (
     <MainLayout user={session?.user}>
          <div className="rounded-lg bg-gray-300 p-6 text-black shadow-sm">
            <h1 className="text-2xl font-bold">Test Page</h1>
              <CalendarBox />
          </div>
        </MainLayout>
  );
  // return (
  //   <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#15162c] to-[#0B2366] text-white">
  //     <div className="container flex flex-col items-center justify-center gap-8 px-4 py-16">
  //       <h1 className="text-4xl font-extrabold tracking-tight sm:text-[4rem]">
  //         Calendar <span className="text-[hsl(200,100%,70%)]">Page</span>
  //       </h1>
        
  //       <div className="flex flex-col items-center gap-4">
  //         <Link
  //           href="/"
  //           className="rounded-full bg-white/10 px-6 py-2 font-semibold no-underline transition hover:bg-white/20"
  //         >
  //           ← Back to Home
  //         </Link>
          
  //         {session ? (
  //           <div className="flex flex-col items-center gap-4">
  //             <p className="text-xl text-white">
  //               Welcome, {session.user?.name}!
  //             </p>
  //             <CalendarBox />
  //           </div>
  //         ) : (
  //           <div className="flex flex-col items-center gap-4">
  //             <p className="text-xl text-white">
  //               Please sign in to view the calendar
  //             </p>
  //             <Link
  //               href="/api/auth/signin"
  //               className="rounded-full bg-white/10 px-10 py-3 font-semibold no-underline transition hover:bg-white/20"
  //             >
  //               Sign in
  //             </Link>
  //           </div>
  //         )}
  //       </div>
  //     </div>
  //   </main>
  // );
}


