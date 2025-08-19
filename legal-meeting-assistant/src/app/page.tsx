import Link from "next/link";

import { LatestPost } from "~/app/_components/post";
import { auth } from "~/server/auth";
import { api, HydrateClient } from "~/trpc/server";

import CalendarBox from "./_components/calendar";

import { useState } from "react";
import { Dialog, DialogBackdrop, DialogPanel, TransitionChild } from '@headlessui/react'
import {HomeIcon, CalendarIcon} from '@heroicons/react/24/outline';

const navigation = [
    { name: "Home", href: "/", icon: HomeIcon, current: true },
    { name: "Calendar", href: "/calendar", icon: CalendarIcon, current: true },
  ];

const teams = [
  { id: 1, name: 'Lawyer', href: "/" , initial:'L', current: false },
  { id: 2, name: 'UniSA', href: "/unisa", initial:'U', current: false }
]

export default async function Home() {
  const hello = await api.post.hello({ text: "It's LMA.\n string from tRPC" });
  const session = await auth();

  if (session?.user) {
    void api.post.getLatest.prefetch();
  }

  return (
    <HydrateClient>
      <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#15162c] to-[#15162c] text-white">
        <div className="container flex flex-col items-center justify-center gap-8 px-4 py-16">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-[5rem]">
                    {/*  Create <span className="text-[hsl(280,100%,70%)]">T3</span> App*/}
                      ICT Capstone Project <span className="text-[hsl(280,100%,70%)] items-center">LegalMeetingAssisntant </span>
          </h1>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:gap-8">
            {/* <Link
              className="flex max-w-xs flex-col gap-4 rounded-xl bg-white/10 p-4 hover:bg-white/20"
              href="https://create.t3.gg/en/usage/first-steps"
              target="_blank"
            >
              <h3 className="text-2xl font-bold">First Steps →</h3>
              <div className="text-lg">
                Just the basics - Everything you need to know to set up your
                database and authentication.
              </div>
            </Link>
            <Link
              className="flex max-w-xs flex-col gap-4 rounded-xl bg-white/10 p-4 hover:bg-white/20"
              href="https://create.t3.gg/en/introduction"
              target="_blank"
            >
              <h3 className="text-2xl font-bold">Documentation →</h3>
              <div className="text-lg">
                Learn more about Create T3 App, the libraries it uses, and how
                to deploy it.
              </div>
            </Link> */}
            <Link className="flex max-w-xs flex-col gap-0 rounded-xl bg-white/10 p-4 hover:bg-white/20"
              href="https://github.com/Oka117/LegalMeetingAssistant"
              target="_blank"
            >
              <h3 className="text-2xl font-bold">Github</h3>
              <div className="text-lg">
                Our github repository for tracking the development
                Now it's private. Only for group members edit & view.
              </div>
            </Link>
            <Link className="flex max-w-xs flex-col gap-0 rounded-xl bg-white/10 p-4 hover:bg-white/20"
              href="/calendar"
            >
              <h3 className="text-2xl font-bold">Calendar</h3>
              <div className="text-lg">
                Calendar Page for development
              </div>
            </Link>
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="text-2xl text-white">
              {hello ? hello.greeting : "Loading tRPC query..."}
            </p>

            <div className="flex flex-col items-center justify-center gap-4">
              <p className="text-center text-2xl text-white">
                {session && <span>Logged in as {session.user?.name}</span>}
              </p>
              <Link
                href={session ? "/api/auth/signout" : "/api/auth/signin"}
                className="rounded-full bg-white/10 px-10 py-3 font-semibold no-underline transition hover:bg-white/20"
              >
                {session ? "Sign out" : "Sign in"}
              </Link>
              {/* modules after log in */}
              {session && (
                <div>
                  <form className="w-full max-w-md">
                    <textarea
                      className="w-full rounded-md border border-gray-300 p-2"
                      rows={2}
                      placeholder="Type your message..."
                    />
                    <button
                      type="submit"
                      className="mt-2 rounded-md bg-blue-500 px-4 py-2 text-white"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}


                      </div>
                      <div className="flex flex-col items-center gap-2">
                          <p className="text-2xl text-white">
                            This is a simple legal meeting assistant app built with T3 stack.
                            <br />
                          </p>
                      </div>
          </div>

          {session?.user && <LatestPost />}
        </div>
      </main>
    </HydrateClient>
  );
}
