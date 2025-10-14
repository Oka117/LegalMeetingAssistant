import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "../trpc";

const baseMeetingInput = z.object({
  title: z.string().trim().min(1, "Title is required"),
  scheduledFor: z.string().datetime({ message: "Invalid meeting date" }),
  location: z.string().trim().min(1).optional().nullable(),
  description: z.string().trim().min(1).optional().nullable(),
});

export const meetingRouter = createTRPCRouter({
  list: publicProcedure
    .input(z.object({ includeCanceled: z.boolean().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const includeCanceled = input?.includeCanceled ?? false;

      return ctx.db.meeting.findMany({
        where: includeCanceled ? undefined : { canceled: false },
        orderBy: { scheduledFor: "asc" },
      });
    }),

  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.meeting.findUnique({ where: { id: input.id } });
    }),

  create: publicProcedure.input(baseMeetingInput).mutation(async ({ ctx, input }) => {
    return ctx.db.meeting.create({
      data: {
        title: input.title,
        scheduledFor: new Date(input.scheduledFor),
        location: input.location ?? null,
        description: input.description ?? null,
      },
    });
  }),

  update: publicProcedure
    .input(baseMeetingInput.extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.meeting.update({
        where: { id: input.id },
        data: {
          title: input.title,
          scheduledFor: new Date(input.scheduledFor),
          location: input.location ?? null,
          description: input.description ?? null,
        },
      });
    }),

  cancel: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.meeting.update({
        where: { id: input.id },
        data: { canceled: true },
      });
    }),
});