import type { PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "../trpc";

type ProtectedContext = {
  db: PrismaClient;
  session: { user: { id: string } };
};

const assertOwnedMeeting = async (ctx: ProtectedContext, meetingId: string) => {
  const meeting = await ctx.db.meeting.findFirst({
    where: { id: meetingId, ownerId: ctx.session.user.id },
  });

  if (!meeting) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }

  return meeting;
};

export const transcriptRouter = createTRPCRouter({
  upsertMeeting: protectedProcedure
    .input(z.object({ title: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const meeting = await ctx.db.meeting.create({
        data: {
          title: input.title ?? "Untitled",
          ownerId: ctx.session.user.id,
        },
      });
      return meeting;
    }),

  addLine: protectedProcedure
    .input(z.object({
      meetingId: z.string(),
      speaker: z.string(),
      text: z.string(),
      timestampSec: z.number().int().nonnegative(),
    }))
    .mutation(async ({ ctx, input }) => {
      await assertOwnedMeeting(ctx, input.meetingId);

      const { meetingId, speaker, text, timestampSec } = input;
      return ctx.db.transcriptLine.create({ data:{
          meeting: { connect: { id: meetingId } },
          speaker,
          text,
          timestampSec,
        },});
    }),

  addConsent: protectedProcedure
    .input(z.object({
      meetingId: z.string(),
      notedBy: z.string().optional(),
      text: z.string().default("Client consent recorded"),
      atSeconds: z.number().int().nonnegative(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { meetingId, notedBy, text, atSeconds } = input;
      return ctx.db.consent.create({ data:{
          meeting: { connect: { id: meetingId } },
          notedBy: notedBy ?? null,
          text,
          atSeconds,
        }, });
    }),

  list: protectedProcedure
    .input(z.object({ meetingId: z.string() }))
    .query(async ({ ctx, input }) => {
      await assertOwnedMeeting(ctx, input.meetingId);
      
      return ctx.db.meeting.findUnique({
        where: { id: input.meetingId },
        include: {
          transcripts: { orderBy: [{ timestampSec: "asc" }, { createdAt: "asc" }] },
          consents: { orderBy: { createdAt: "asc" } },
        },
      });
    }),
});
