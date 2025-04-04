import {z} from 'zod'
import {EmailSchema, NameSchema} from '../auth/auth-schemas'

export type FindPersonEmailInput = z.infer<typeof FindPersonEmailInputSchema>
export type PeopleDataLabsEnrichCompanyInput = z.infer<
	typeof PeopleDataLabsEnrichCompanyInputSchema
>

export const EnrichmentFormSchema = z.object({
	firstName: NameSchema.optional(),
	lastName: NameSchema.optional(),
	email: EmailSchema.optional(),
	companyName: z.string().optional(),
	companyPosition: z.string().optional(),
	phoneNumber: z.string().optional(),
	linkedinProfileUrl: z.string().optional(),
	notes: z.string().optional(),
})

export const ApolloResponseSchema = z
	.object({
		person: z
			.object({
				id: z.string(),
				first_name: z.string(),
				last_name: z.string(),
				email: z
					.string()
					.transform(value => value.trim().toLowerCase())
					.nullable(),
				email_status: z.string().nullable(),
				extrapolated_email_confidence: z.number().nullable(),
				title: z.string().nullable(),
				linkedin_url: z.string().nullable(),
				twitter_url: z.string().nullable(),
				facebook_url: z.string().nullable(),
				github_url: z.string().nullable(),
				photo_url: z.string().nullable(),
				personal_emails: z.array(z.string()).optional(),
				organization: z
					.object({
						id: z.string(),
						name: z.string(),
						website_url: z.string().nullable(),
						linkedin_url: z.string().nullable(),
						logo_url: z.string().nullable(),
						primary_domain: z.string().nullable(),
						country: z.string().nullable(),
						estimated_num_employees: z.number().nullable(),
					})
					.passthrough()
					.optional(),
			})
			.passthrough(),
	})
	.passthrough()

const ContactOutProfileSchema = z.object({
	url: z.string(),
	email: z.array(z.string().transform(value => value.trim().toLowerCase())),
	work_email: z.array(
		z.string().transform(value => value.trim().toLowerCase()),
	),
	personal_email: z.array(
		z.string().transform(value => value.trim().toLowerCase()),
	),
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

export const ContactOutResponseSchema = z.object({
	status_code: z.number(),
	metadata: z.object({
		page: z.number(),
		page_size: z.number(),
		total_results: z.number(),
	}),
	profiles: z.array(z.any()).or(
		z.record(
			z.string(),
			z.object({
				li_vanity: z.string(),
				full_name: z.string(),
				title: z.string().nullable(),
				headline: z.string().nullable(),
				company: z
					.object({
						name: z.string(),
						url: z.string().nullable(),
						linkedin_company_id: z.number(),
						domain: z.string().nullable(),
						email_domain: z.string().nullable(),
						overview: z.string(),
						logo_url: z.string().nullable(),
						size: z.number().nullable(),
						website: z.string().nullable(),
					})
					.passthrough(),
				profile_picture_url: z.string().nullable(),
				contact_info: z.object({
					emails: z.array(
						z.string().transform(value => value.trim().toLowerCase()),
					),
					work_emails: z.array(
						z.string().transform(value => value.trim().toLowerCase()),
					),
					work_email_status: z
						.record(z.string(), z.string())
						.or(z.array(z.any())),
					personal_emails: z.array(
						z.string().transform(value => value.trim().toLowerCase()),
					),
					phones: z.array(z.string()),
				}),
			}),
		),
	),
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
				work_email: z
					.string()
					.transform(value => value.trim().toLowerCase())
					.nullable(),
				personal_emails: z.array(
					z.string().transform(value => value.trim().toLowerCase()),
				),
				mobile_phone: z.string().nullable(),
				job_title: z.string().nullable(),
				job_company_name: z.string().nullable(),
				job_company_website: z.string().nullable(),
				job_company_size: z.string().nullable(),
				job_company_linkedin_url: z.string().nullable(),
				phone_numbers: z.array(z.string()),
				emails: z.array(
					z.object({
						address: z.string().transform(value => value.trim().toLowerCase()),
						type: z
							.enum(['professional', 'personal', 'current_professional'])
							.nullable(),
						first_seen: z.string().date(),
						last_seen: z.string().date(),
						num_sources: z.number(),
					}),
				),
				profiles: z.array(
					z.object({
						network: z.string().nullable(),
						id: z.string().nullable(),
						url: z.string().nullable(),
						username: z.string().nullable(),
						num_sources: z.number().nullable(),
						first_seen: z.string().date().nullable(),
						last_seen: z.string().date().nullable(),
					}),
				),
			})
			.passthrough(),
		dataset_version: z.string(),
	})
	.passthrough()

const FindPersonEmailInputSchema = z
	.object({
		full_name: z.string(),
		domain: z.string(),
	})
	.or(
		z.object({
			first_name: z.string(),
			last_name: z.string(),
			domain: z.string(),
		}),
	)
	.or(
		z.object({
			full_name: z.string(),
			company_name: z.string(),
		}),
	)
	.or(
		z.object({
			first_name: z.string(),
			last_name: z.string(),
			company_name: z.string(),
		}),
	)
	.or(
		z.object({
			full_name: z.string(),
			domain: z.string(),
			company_name: z.string(),
		}),
	)
	.or(
		z.object({
			first_name: z.string(),
			last_name: z.string(),
			domain: z.string(),
			company_name: z.string(),
		}),
	)

export const FindPersonEmailResponseSchema = z.discriminatedUnion('success', [
	z.object({
		success: z.literal(true),
		input: FindPersonEmailInputSchema,
		results: z.object({
			alternatives: z.array(z.any()),
			email: z.string().transform(value => value.trim().toLowerCase()),
			validation: z.string(),
		}),
	}),
	z.object({
		success: z.literal(false),
		input: FindPersonEmailInputSchema,
		error: z.enum([
			'bad_request',
			'not_authorized',
			'upgrade_needed',
			'no_result',
			'blacklisted',
		]),
		error_explained: z.string(),
	}),
])

export const FindEmailByLinkedinUrlResponseSchema = z.discriminatedUnion(
	'success',
	[
		z.object({
			success: z.literal(true),
			input: z.object({
				linkedin_url: z.string(),
			}),
			results: z.object({
				alternatives: z.array(z.any()),
				companyName: z.string(),
				email: z.string().transform(value => value.trim().toLowerCase()),
				fullName: z.string(),
				title: z.string(),
				validation: z.string(),
			}),
		}),
		z.object({
			success: z.literal(false),
			input: z.object({
				linkedin_url: z.string(),
			}),
			error: z.enum([
				'bad_request',
				'not_authorized',
				'upgrade_needed',
				'no_result',
				'blacklisted',
			]),
			error_explained: z.string(),
		}),
	],
)

export const ValidateEmailResponseSchema = z.discriminatedUnion('success', [
	z.object({
		success: z.literal(true),
		input: z.object({
			email: z.string().transform(value => value.trim().toLowerCase()),
		}),
		validation: z.string(),
	}),
	z.object({
		success: z.literal(false),
		input: z.object({
			email: z.string().transform(value => value.trim().toLowerCase()),
		}),
		error: z.string(),
		error_explained: z.string(),
	}),
])

const PeopleDataLabsEnrichCompanyInputSchema = z
	.object({
		companyName: z.string(),
		domain: z.string(),
		linkedInUrl: z.string().optional(),
	})
	.or(
		z.object({
			companyName: z.string(),
			linkedInUrl: z.string().optional(),
		}),
	)
	.or(
		z.object({
			domain: z.string(),
			linkedInUrl: z.string().optional(),
		}),
	)
	.or(
		z.object({
			companyName: z.string(),
		}),
	)

export const PeopleDataLabsEnrichCompanyResponseSchema = z
	.object({
		status: z.number(),
		name: z.string(),
		display_name: z.string(),
		size: z.string(),
		linkedin_url: z.string(),
		linkedin_id: z.string(),
		linkedin_slug: z.string(),
		profiles: z.array(z.string()),
		website: z.string().nullable(),
		alternative_names: z.array(z.string()),
		alternative_domains: z.array(z.string()),
		dataset_version: z.string(),
	})
	.passthrough()

export const CoreSignalResponseSchema = z
	.object({
		detail: z.string().optional(),
	})
	.or(
		z
			.object({
				id: z.number(),
				name: z.string(),
				first_name: z.string(),
				last_name: z.string(),
				title: z.string().nullable(),
				user_generated_headline: z.string(),
				url: z.string(),
				canonical_url: z.string(),
				member_shorthand_name: z.string(),
				created: z.string(),
				last_updated: z.string(),
				logo_url: z.string(),
				member_experience_collection: z.array(
					z
						.object({
							id: z.number(),
							member_id: z.number(),
							title: z.string().nullable(),
							location: z.string().nullable(),
							company_name: z.string().nullable(),
							company_url: z.string().nullable(),
							company_id: z.number().nullable(),
						})
						.passthrough(),
				),
			})
			.passthrough(),
	)

export const RocketSearchResponseSchema = z
	.object({
		profile_list: z.object({
			id: z.number(),
			name: z.string(),
		}),
		id: z.number(),
		status: z.string(),
		name: z.string(),
		profile_pic: z.string(),
		linkedin_url: z.string(),
		links: z.record(z.string(), z.string()),
		location: z.string().nullable(),
		current_title: z.string().nullable(),
		current_employer: z.string().nullable(),
		current_employer_id: z.number().nullable(),
		current_employer_domain: z.string().nullable(),
		current_employer_website: z.string().nullable(),
		current_employer_linkedin_url: z.string().nullable(),
		emails: z.array(
			z.object({
				email: z.string().transform(value => value.trim().toLowerCase()),
				smtp_valid: z.string(),
				type: z.string(),
				last_validation_check: z.string().date(),
				grade: z.string(),
			}),
		),
		phones: z.array(
			z.object({
				number: z.string(),
				type: z.string(),
				validity: z.string(),
				recommended: z.boolean(),
				premium: z.boolean(),
				last_checked: z.string(),
			}),
		),
	})
	.passthrough()
