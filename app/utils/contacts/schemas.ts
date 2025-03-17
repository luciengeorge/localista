import {Channel} from '@prisma/client'
import {z} from 'zod'
import {EmailSchema, NameSchema} from '../auth/auth-schemas'
import {CustomFieldFormFieldSchema} from '../custom-field/schema'

export const ColumnVisibilityFormSchema = z.object({
	column: z.string(),
})

export const ContactFormSchema = z.object({
	crmConnection: z.string().optional(),
	crmProvider: z.string().optional(),
	imageUrl: z.string().optional(),
	preferredCommunicationChannel: z
		.nativeEnum(Channel)
		.optional()
		.default(Channel.EMAIL),
	email: EmailSchema.optional(),
	firstName: NameSchema,
	lastName: NameSchema,
	birthdate: z.string().optional(),
	phone: z.string().optional(),
	instagramHandle: z.string().optional(),
	description: z.string().optional(),
	rating: z.number().optional(),
	customFields: z.array(CustomFieldFormFieldSchema),
	eventId: z.string().optional(),
	phone_full: z.string().optional(),
	companyName: z.string().optional(),
	companyPosition: z.string().optional(),
	linkedinProfileUrl: z.string().optional(),
	checkIn: z
		.string()
		.optional()
		.transform(value => value === 'true'),
})
