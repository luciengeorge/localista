import {
	Channel,
	type Company,
	type Contact,
	type ContactCustomField,
	type ContactImage,
	type ContactImageVariant,
	type ContactTag,
	type Tag,
} from '@prisma/client'
import {z} from 'zod'
import {type ResponseDataSchema} from '~/routes/api+/contacts+/extract-fields'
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
}

export type ExtractFieldsMatch = z.infer<
	typeof ResponseDataSchema
>['matches'][number]
