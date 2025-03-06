import {z} from 'zod'
import {EmailSchema} from '../auth-schemas'

export const ApolloResponseSchema = z
	.object({
		person: z
			.object({
				id: z.string(),
				first_name: z.string(),
				last_name: z.string(),
				email: EmailSchema.nullable(),
				email_status: z.string().nullable(),
				extrapolated_email_confidence: z.number().nullable(),
				title: z.string().nullable(),
				linkedin_url: z.string().nullable(),
				twitter_url: z.string().nullable(),
				facebook_url: z.string().nullable(),
				github_url: z.string().nullable(),
				photo_url: z.string().nullable(),
			})
			.passthrough(),
		organization: z
			.object({
				id: z.string(),
				name: z.string(),
				website_url: z.string().nullable(),
				linkedin_url: z.string().nullable(),
				logo_url: z.string().nullable(),
				primary_domain: z.string().nullable(),
				country: z.string().nullable(),
			})
			.passthrough()
			.optional(),
		personal_emails: z.array(z.string()).optional(),
	})
	.passthrough()

const ContactOutProfileSchema = z.object({
	url: z.string(),
	email: z.array(EmailSchema),
	work_email: z.array(EmailSchema),
	personal_email: z.array(EmailSchema),
	phone: z.array(z.string()),
	github: z.array(z.string()),
	twitter: z.array(z.string()),
	full_name: z.string(),
	profile_picture_url: z.string().nullable(),
	headline: z.string().nullable(),
	country: z.string(),
	company: z.object({
		name: z.string(),
		url: z.string().nullable(),
		domain: z.string(),
		email_domain: z.string(),
		website: z.string().nullable(),
		logo_url: z.string().nullable(),
	}),
})
export const ContactOutLinkedinResponseSchema = z.object({
	status_code: z.number(),
	profile: z.array(ContactOutProfileSchema).or(ContactOutProfileSchema),
})

export const PeopleDataLabsResponseSchema = z
	.object({
		status: z.number(),
		likelihood: z.number(),
		data: z
			.object({
				id: z.string(),
				first_name: z.string().nullable(),
				last_name: z.string().nullable(),
				linkedin_url: z.string().nullable(),
				facebook_url: z.string().nullable(),
				twitter_url: z.string().nullable(),
				work_email: EmailSchema.nullable(),
				personal_emails: z.array(EmailSchema),
				mobile_phone: z.string().nullable(),
				job_title: z.string().nullable(),
				job_company_name: z.string().nullable(),
				phone_numbers: z.array(z.string()),
				emails: z.array(
					z.object({
						address: EmailSchema,
						type: z.enum(['professional', 'personal']).nullable(),
						first_seen: z.string().date(),
						last_seen: z.string().date(),
						num_sources: z.number(),
					}),
				),
				profiles: z.array(
					z.object({
						network: z.string(),
						id: z.string(),
						url: z.string(),
						username: z.string(),
						num_sources: z.number(),
						first_seen: z.string().date(),
						last_seen: z.string().date(),
					}),
				),
			})
			.passthrough(),
		dataset_version: z.string(),
	})
	.passthrough()
