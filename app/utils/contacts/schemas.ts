import {Channel} from '@prisma/client'
import {z} from 'zod'
import {EmailSchema, NameSchema} from '../auth_schemas'
import {CustomFieldFormDataSchema} from '../customFields/schemas'

export const CustomFieldSchema = z.object({
	id: z.string(),
	contactCustomFieldId: z.string().optional(),
	label: z.string(),
	customField: CustomFieldFormDataSchema,
})

export const ContactFormSchema = z.object({
	preferredCommunicationChannel: z
		.nativeEnum(Channel)
		.optional()
		.default(Channel.EMAIL),
	email: EmailSchema,
	firstName: NameSchema,
	lastName: NameSchema,
	birthdate: z.string().optional(),
	phone: z.string().optional(),
	instagramHandle: z.string().optional(),
	description: z.string().optional(),
	customFields: z.array(CustomFieldSchema),
	eventId: z.string().optional(),
	checkIn: z
		.string()
		.optional()
		.transform(value => value === 'true'),
})
