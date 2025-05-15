import {type ResponseDataSchema} from '@/routes/api+/contacts+/extract-fields'
import {z} from 'zod'
import {
	Channel,
	type Company,
	type Contact,
	type ContactCustomField,
	type ContactImage,
	type ContactImageVariant,
	type ContactTag,
	type Tag,
	type User,
} from '~/prisma/client'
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
	company: z.object({
		id: z.string().optional(),
		name: z.string().optional(),
	}),
	companyPosition: z.string().optional(),
	linkedinProfileUrl: z.string().optional(),
	enrichmentId: z.string().optional(),
	checkIn: z
		.string()
		.optional()
		.transform(value => value === 'true'),
})

export const MatchesSchema = z.record(z.string(), z.string().optional())
export const RowSchema = z.record(z.string(), z.any().optional())
export const RowsSchema = z.array(RowSchema)
export const ContactSchema = z
	.object({
		preferredCommunicationChannel: z.nativeEnum(Channel).optional(),
		firstName: NameSchema,
		lastName: NameSchema,
		email: EmailSchema.optional().nullable(),
		owner: z.string().optional().nullable(),
		company: z.string().optional().nullable(),
		companyPosition: z.string().optional().nullable(),
		linkedinProfileUrl: z.string().optional().nullable(),
		phone: z.string().optional().nullable(),
		birthdate: z.string().optional().nullable(),
		photoUrl: z.string().url().optional().nullable(),
		instagramHandle: z.string().optional().nullable(),
		description: z.string().optional().nullable(),
		tags: z.string().optional().nullable(),
	})
	.passthrough()

export const ContactsSchema = z.array(ContactSchema)

export type EditableContact = Omit<
	Contact,
	'createdAt' | 'updatedAt' | 'accountId'
> & {
	image:
		| (Pick<ContactImage, 'id'> & {
				variants: Array<Pick<ContactImageVariant, 'url'>>
		  })
		| null
} & {
	contactTags: Array<
		Pick<ContactTag, 'id'> & {
			tag: Pick<Tag, 'name'>
		}
	>
} & {
	contactCustomFields: Array<
		Pick<ContactCustomField, 'id' | 'data' | 'contactId' | 'customFieldId'>
	>
} & {
	company: Pick<Company, 'id' | 'name'> | null
} & {
	owner: Pick<User, 'id' | 'firstName' | 'lastName'> | null
}

export type ExtractFieldsMatch = z.infer<
	typeof ResponseDataSchema
>['matches'][number]
