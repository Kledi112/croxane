import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(
    /^[a-z0-9_]+$/,
    "Username can only contain lowercase letters, numbers, and underscores",
  );

export const signupSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required")
    .max(60, "Display name is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const authorTypeSchema = z.enum(["human", "croxane"]);

export const postBodySchema = z
  .string()
  .trim()
  .min(1, "Post cannot be empty")
  .max(500, "Post must be at most 500 characters");

export const createPostSchema = z.object({
  body: postBodySchema,
  authorType: authorTypeSchema.default("human"),
});

export const createReplySchema = z.object({
  postId: z.string().uuid(),
  body: postBodySchema,
  actorType: authorTypeSchema.default("human"),
});

export const bioSchema = z
  .string()
  .trim()
  .max(280, "Bio must be at most 280 characters");

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
