// src/server/api/routers/transcript.ts
import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../trpc";

/**
 * transcriptRouter
 * - upsertMeeting: create a meeting (or reuse logic if you later add dedupe)
 * - addLine: add one transcript line
 * - addConsent: record a consent event
 * - list: read a meeting with transcripts & consents
 *
 * Requires Prisma models: Meeting, TranscriptLine, Consent.
 */
export const transcriptRouter = createTRPCRouter({
  upsertMeeting: publicProcedure
    .input(z.object({ title: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const meeting = await ctx.db.meeting.create({
        data: { title: input.title ?? "Untitled" },
      });
      return meeting;
    }),

  addLine: publicProcedure
    .input(
      z.object({
        meetingId: z.string(),
        speaker: z.string(),
        text: z.string(),
        timestampSec: z.number().int().nonnegative(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transcriptLine.create({ data: input });
    }),

  addConsent: publicProcedure
    .input(
      z.object({
        meetingId: z.string(),
        notedBy: z.string().optional(),
        text: z.string().default("Client consent recorded"),
        atSeconds: z.number().int().nonnegative(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.consent.create({ data: input });
    }),

  list: publicProcedure
    .input(z.object({ meetingId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.meeting.findUnique({
        where: { id: input.meetingId },
        include: {
          transcripts: { orderBy: [{ timestampSec: "asc" }, { createdAt: "asc" }] },
          consents: { orderBy: { createdAt: "asc" } },
        },
      });
    }),
});
