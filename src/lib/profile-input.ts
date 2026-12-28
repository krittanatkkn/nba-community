import { z } from "zod";

// The database enforces the same rules. This copy gives members a clear message.
export const profileInput = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a display name.")
    .max(40, "Use 40 characters or fewer.")
    .regex(/^[^\p{Cc}]*$/u, "Remove the unusual characters."),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Use 3 to 20 letters, numbers or underscores."),
  favouriteTeamId: z
    .union([z.literal(""), z.string().regex(/^\d{1,15}$/, "Pick a team from the list.")])
    .transform((value) => (value === "" ? null : Number(value))),
});
