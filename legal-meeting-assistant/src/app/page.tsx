import Link from "next/link";

import { auth } from "~/server/auth";
import { api, HydrateClient } from "~/trpc/server";
import RedirectOverlay from "../app/_components/redirectOverlay";
import { unstable_noStore as noStore } from "next/cache";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function Home() {
  noStore();
  const session = await auth();

  if (session?.user) {
    void api.post.getLatest.prefetch();
    return (
      <HydrateClient>
        <RedirectOverlay name={session.user.name ?? undefined} />
      </HydrateClient>
    );
  }

  return (
    <HydrateClient>
      <div className="relative min-h-screen bg-white dark:bg-gray-900">
        <div className="relative h-80 overflow-hidden md:absolute md:left-0 md:h-full md:w-1/3 lg:w-1/2"
        style={{ backgroundColor: "#0153A0" }}>
          <img
            alt="Team collaborating around a table"
            src="https://images.unsplash.com/photo-1525130413817-d45c1d127c42?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=crop&w=1920&q=60&blend=0153A0&sat=-100&blend-mode=multiply"
            className="size-full object-cover"
          />
          <svg
            viewBox="0 0 926 676"
            aria-hidden="true"
            className="absolute -bottom-24 left-24 w-[231.5px] transform-gpu blur-[118px]"
          >
            <path
              d="m254.325 516.708-90.89 158.331L0 436.427l254.325 80.281 163.691-285.15c1.048 131.759 36.144 345.144 168.149 144.613C751.171 125.508 707.17-93.823 826.603 41.15c95.546 107.978 104.766 294.048 97.432 373.585L685.481 297.694l16.974 360.474-448.13-141.46Z"
              fill="url(#60c3c621-93e0-4a09-a0e6-4c228a0116d8)"
              fillOpacity=".4"
            />
            <defs>
              <linearGradient
                id="60c3c621-93e0-4a09-a0e6-4c228a0116d8"
                x1="926.392"
                x2="-109.635"
                y1=".176"
                y2="321.024"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#0153A0" />
                <stop offset={1} stopColor="#7fb3e0" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div className="relative mx-auto flex min-h-screen w-full items-center justify-center px-6 py-24 sm:py-32 md:pl-[33%] lg:px-8 lg:py-40">
          <div className="md:ml-auto md:w-2/3 lg:w-1/2 lg:pl-24 xl:pl-32">
            <h2 className="text-2xl font-semibold" style={{ color: "#0153A0" }}>University of South Australia: ICT Capstone Project</h2>
            <p className="mt-10 text-7xl font-semibold tracking-tight text-gray-900 sm:text-6xl dark:text-white">
              Welcome to
            </p>
            <p className="text-7xl font-semibold tracking-tight text-gray-900 sm:text-6xl dark:text-white">
              Legal Meeting Assistant
            </p>
            <p className="mt-10 text-2xl text-gray-600 dark:text-gray-300">
              Legal Meeting Assistant streamlines your meeting preparation with transcription, scheduling, and
              collaboration tools designed for modern legal teams.
            </p>
            {!session?.user &&(
              <p className="mt-10 text-2xl dark:text-gray-300" style={{ color: "#0153A0" }}>
              You must be logged in to use the app
            </p>
            )}
            {session?.user && (
              <p className="mt-8 text-2xl text-gray-600 dark:text-gray-300">
                Hello, <span className="font-semibold text-gray-900 dark:text-white">{session.user.name}</span> !
              </p>
            )}
            <div className="mt-14 flex flex-col gap-6 sm:flex-row">
              {session?.user && (
              <Link
                href="/homePage"
                className="inline-flex items-center justify-center rounded-xl px-8 py-4 text-xl font-semibold text-white shadow-lg transition-all focus-visible:outline-2 focus-visible:outline-offset-2 dark:shadow-none"
                style={{ backgroundColor: "#0153A0" }}
                >
                Visit the Home Page
              </Link>
              )}
              <Link
                href={session ? "/api/auth/signout" : "/api/auth/signin"}
                className="inline-flex items-center justify-center rounded-xl px-8 py-4 text-xl font-semibold text-white shadow-lg transition-all focus-visible:outline-2 focus-visible:outline-offset-2 dark:shadow-none"
                style={{ backgroundColor: "#0153A0" }}
                >
                {session ? "Sign out" : "Sign in"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </HydrateClient>
  );
}
