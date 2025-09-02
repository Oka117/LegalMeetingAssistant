import Link from "next/link";

import { LatestPost } from "~/app/_components/post";
import { auth } from "~/server/auth";
import { api, HydrateClient } from "~/trpc/server";
import MainLayout from "../_components/mainLayout";
import CalendarBox from "../_components/calendar";

export default async function CalendarPage() {
  const session = await auth();

  return (
    <MainLayout user={session?.user}>
          <CalendarBox />
        </MainLayout>
      );
}


