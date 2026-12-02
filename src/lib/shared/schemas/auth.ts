import { z } from 'zod';

export const signUpInputSchema = z.object({
	name: z.string().trim().min(1, 'Enter your name.').max(80),
	email: z.email('Enter a valid email address.').max(254),
	password: z.string().min(8, 'Use at least 8 characters.').max(128)
});

export const signInInputSchema = z.object({
	email: z.email('Enter a valid email address.').max(254),
	password: z.string().min(1, 'Enter your password.').max(128)
});

export type SignUpInput = z.infer<typeof signUpInputSchema>;
export type SignInInput = z.infer<typeof signInInputSchema>;
