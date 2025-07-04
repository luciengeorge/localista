import {Usage} from '@prisma/client'
import {capitalCase} from 'change-case'
import {z} from 'zod'

export const CODE_QUERY_PARAM = 'code'
export const TARGET_QUERY_PARAM = 'target'
export const TYPE_QUERY_PARAM = 'type'
export const REDIRECT_TO_QUERY_PARAM = 'redirectTo'

export const EmailSchema = z
	.string({required_error: 'Please enter an email address'})
	.email({message: 'Please enter a valid email address'})
	.transform(value => value.toLowerCase().trim())

export const NameSchema = z
	.string({required_error: 'Name is required'})
	.min(2, {message: 'Name is too short'})
	.max(40, {message: 'Name is too long'})
	.transform(value => capitalCase(value.trim()))

export const UserSchema = z.object({
	email: EmailSchema,
	redirectTo: z.string().optional(),
})

const PasswordSchema = z
	.string({required_error: 'Please enter a password'})
	.min(12, {message: 'Password is too short'})
	.max(100, {message: 'Password is too long'})
	.regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/, {
		message:
			'Password should be at least 12 characters and must contain at least one uppercase letter, one lowercase letter, and one number',
	})

export const TeamSizeSchema = z.enum(['1-3', '4-10', 'More than 10'])
export const NumberOfEventsSchema = z.enum([
	'1-5',
	'6-10',
	'11-20',
	'More than 20',
])

export const OnboardingFormSchema = z
	.object({
		email: EmailSchema,
		firstName: NameSchema,
		lastName: NameSchema,
		role: z.string(),
		clientId: z.string().optional(),
		verificationId: z.string(),
		companyName: z.string(),
		usage: z.nativeEnum(Usage),
		teamSize: TeamSizeSchema,
		password: PasswordSchema,
		confirmPassword: PasswordSchema,
		agreeToTermsOfServiceAndPrivacyPolicy: z.boolean({
			required_error: 'Please agree to the terms of service and privacy policy',
		}),
		numberOfEvents: z.string(),
		remember: z.boolean().optional(),
		redirectTo: z.string().optional(),
	})
	.superRefine(({confirmPassword, password}, ctx) => {
		if (password !== confirmPassword) {
			ctx.addIssue({
				path: ['confirmPassword'],
				code: z.ZodIssueCode.custom,
				message: 'Passwords do not match',
			})
			return z.NEVER
		}
	})

export const LoginSchema = z.object({
	email: z.string({required_error: 'Please enter an email address'}),
	password: PasswordSchema,
	remember: z.boolean().optional(),
	redirectTo: z.string().optional(),
})

export const VerificationTypeSchema = z.enum(['onboarding', 'reset_password'])
export type VerificationTypes = z.infer<typeof VerificationTypeSchema>
export const VerifySchema = z.object({
	[CODE_QUERY_PARAM]: z
		.string({required_error: 'Verification code is required'})
		.min(6)
		.max(6),
	[TYPE_QUERY_PARAM]: VerificationTypeSchema,
	[TARGET_QUERY_PARAM]: z.string(),
	phone: z.string(),
	[REDIRECT_TO_QUERY_PARAM]: z.string().optional(),
})

export const ForgotPasswordSchema = z.object({
	email: EmailSchema,
})

export const ResetPasswordSchema = z
	.object({
		password: PasswordSchema,
		confirmPassword: PasswordSchema,
	})
	.refine(({password, confirmPassword}) => password === confirmPassword, {
		message: 'Passwords do not match',
		path: ['confirmPassword'],
	})

export const ClientOverrideSchema = z.object({
	id: z.string(),
})
