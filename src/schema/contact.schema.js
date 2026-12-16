import { z } from "zod";

export const contactSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80)
      .openapi({ example: "Ada Okafor" }),
    email: z
      .email("Valid email is required")
      .max(120)
      .openapi({ example: "ada@example.com" }),
    message: z
      .string()
      .trim()
      .min(10, "Message must be at least 10 characters")
      .max(2000)
      .openapi({ example: "Hi, I have a question about hosting." }),
    // Honeypot: real users never see or fill this. Bots usually do.
    website: z.string().max(200).optional(),
  }),
});
