import type { PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "../trpc";

const baseMeetingInput = z.object({
  title: z.string().trim().min(1, "Title is required"),
  scheduledFor: z.string().datetime({ message: "Invalid meeting date" }),
  mode: z.enum(["IN_PERSON", "ONLINE", "HYBRID"], {
    required_error: "Meeting mode is required",
    invalid_type_error: "Meeting mode is required",
  }),
  location: z.string().trim().min(1).optional().nullable(),
  link: z.string().trim().min(1).optional().nullable(),
  description: z.string().trim().min(1).optional().nullable(),
});
type ProtectedContext = {
  db: PrismaClient;
  session: { user: { id: string } };
};

const ensureMeetingOwnership = async (ctx: ProtectedContext, id: string) => {
  const meeting = await ctx.db.meeting.findFirst({
    where: { id, ownerId: ctx.session.user.id },
  });

  if (!meeting) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }

  return meeting;
};

export const meetingRouter = createTRPCRouter({
  list: protectedProcedure
    .input(z.object({ includeCanceled: z.boolean().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const includeCanceled = input?.includeCanceled ?? false;

      return ctx.db.meeting.findMany({
        where: {
          ownerId: ctx.session.user.id,
          ...(includeCanceled ? {} : { canceled: false }),
        },
        orderBy: { scheduledFor: "asc" },
      });
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ensureMeetingOwnership(ctx, input.id);
    }),

  create: protectedProcedure.input(baseMeetingInput).mutation(async ({ ctx, input }) => {
    return ctx.db.meeting.create({
      data: {
        title: input.title,
        scheduledFor: new Date(input.scheduledFor),
        mode: input.mode,
        location: input.location ?? null,
        link: input.link ?? null,
        description: input.description ?? null,
        ownerId: ctx.session.user.id,
      },
    });
  }),

  update: protectedProcedure
    .input(baseMeetingInput.extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ensureMeetingOwnership(ctx, input.id);

      return ctx.db.meeting.update({
        where: { id: input.id },
        data: {
          title: input.title,
          scheduledFor: new Date(input.scheduledFor),
          mode: input.mode,
          location: input.location ?? null,
          link: input.link ?? null,
          description: input.description ?? null,
        },
      });
    }),

  cancel: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ensureMeetingOwnership(ctx, input.id);
      
      return ctx.db.meeting.update({
        where: { id: input.id },
        data: { canceled: true },
      });
    }),
});