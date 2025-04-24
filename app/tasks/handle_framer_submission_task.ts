import {
	CustomerIoRegion,
	type CustomField,
	CustomFieldDataType,
	Rsvp,
} from '@prisma/client'
import {type InputJsonValue} from '@prisma/client/runtime/library'
import {task} from '@trigger.dev/sdk/v3'
import {camelCase, capitalCase} from 'change-case'
import {RegionEU, RegionUS, TrackClient} from 'customerio-node'
import stringSimilarity from 'string-similarity'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {EmailSchema} from '~/utils/auth/auth-schemas'
import {prisma} from '~/utils/data/db.server'
import {castDate} from '~/utils/date-time/date-time'

const CONTACT_PREDEFINED_FIELDS = [
	{
		canonical: 'email',
		aliases: ['emailAddress', 'contactEmail'],
	},
	{
		canonical: 'firstName',
		aliases: ['first', 'firstNameField', 'givenName'],
	},
	{
		canonical: 'lastName',
		aliases: ['last', 'lastNameField', 'surname', 'familyName'],
	},
	{
		canonical: 'birthdate',
		aliases: ['birthday', 'dateOfBirth', 'dob'],
	},
	{
		canonical: 'description',
		aliases: ['bio', 'about', 'notes'],
	},
	{
		canonical: 'phone',
		aliases: ['phoneNumber', 'contact', 'contactPhone', 'telephone'],
	},
	{
		canonical: 'instagramHandle',
		aliases: ['instagram', 'insta', 'igHandle'],
	},
]

const FramerSubmission = z.object({
	data: z.record(z.string(), z.unknown()),
})

const FramerSchema = z
	.object({
		email: EmailSchema,
		eventId: z.string(),
		firstName: z.string(),
		lastName: z.string(),
		birthdate: z.string().optional().or(z.string().date().optional()),
		description: z.string().optional(),
		phone: z.string().optional(),
		instagramHandle: z.string().optional(),
	})
	.passthrough()

async function findMostSimilarCustomField(
	existingCustomFields: Pick<CustomField, 'id' | 'name' | 'label'>[],
	fieldName: string,
) {
	if (existingCustomFields.length === 0) {
		return null
	}

	const similarities = existingCustomFields.map(customField => ({
		customField,
		similarity: Math.max(
			stringSimilarity.compareTwoStrings(fieldName, customField.name),
			stringSimilarity.compareTwoStrings(fieldName, customField.label),
		),
	}))

	const sortedSimilarities = similarities.sort(
		(a, b) => b.similarity - a.similarity,
	)

	return sortedSimilarities[0]?.similarity &&
		sortedSimilarities[0].similarity > 0.4
		? sortedSimilarities[0].customField
		: null
}

function inferCustomFieldDataType(value: unknown): CustomFieldDataType {
	if (value === null || value === undefined) {
		return CustomFieldDataType.TEXT
	}

	switch (typeof value) {
		case 'string': {
			const parsedDate = castDate(value)
			if (parsedDate) {
				return CustomFieldDataType.DATETIME
			}
			return CustomFieldDataType.TEXT
		}
		case 'number':
			return CustomFieldDataType.NUMBER
		case 'boolean':
			return CustomFieldDataType.BOOLEAN
		default:
			return CustomFieldDataType.TEXT
	}
}

async function handleCustomFields(
	clientId: string,
	contactId: string,
	otherFields: Record<string, unknown>,
) {
	const normalizedFields = Object.fromEntries(
		Object.entries(otherFields).map(([key, value]) => [camelCase(key), value]),
	)

	const existingCustomFields = await prisma.customField.findMany({
		where: {clientId},
		select: {id: true, name: true, label: true},
	})
	for (const [fieldName, fieldValue] of Object.entries(normalizedFields)) {
		const matchedPredefinedField = CONTACT_PREDEFINED_FIELDS.find(
			field =>
				field.canonical === fieldName || field.aliases.includes(fieldName),
		)

		if (matchedPredefinedField) {
			continue
		}

		let customField = await findMostSimilarCustomField(
			existingCustomFields,
			fieldName,
		)

		const datatype = inferCustomFieldDataType(fieldValue)
		if (!customField) {
			customField = await prisma.customField.create({
				data: {
					name: fieldName,
					label: capitalCase(fieldName),
					datatype: datatype,
					clientId,
				},
			})
		}

		await prisma.contactCustomField.upsert({
			where: {
				customFieldId_contactId: {
					customFieldId: customField.id,
					contactId,
				},
			},
			update: {
				data: {value: fieldValue as InputJsonValue},
			},
			create: {
				customFieldId: customField.id,
				contactId,
				data: {value: fieldValue as InputJsonValue},
			},
		})
	}
}

export const handleFramerSubmissionTask = task({
	id: 'framer-submission',
	run: async (payload: unknown) => {
		const payloadResult = FramerSubmission.safeParse(payload)
		if (!payloadResult.success) {
			setAppsignalError(payloadResult.error.errors)
			return
		}
		const {data} = payloadResult.data
		const columns = CONTACT_PREDEFINED_FIELDS.map(field => field.canonical)
		const normalizedPayload = Object.fromEntries(
			Object.entries(data).map(([key, value]) => {
				const camelCasedKey = camelCase(key)
				const bestMatch = stringSimilarity.findBestMatch(
					camelCasedKey,
					columns,
				).bestMatch
				return [
					bestMatch.rating > 0.3 ? bestMatch.target : camelCasedKey,
					value,
				]
			}),
		)

		const result = FramerSchema.safeParse(normalizedPayload)
		if (!result.success) {
			setAppsignalError(result.error.errors)
			return
		}
		const {
			email,
			eventId,
			firstName,
			lastName,
			description,
			phone,
			birthdate,
			instagramHandle,
			...otherFields
		} = result.data

		const event = await prisma.event.findUniqueOrThrow({
			where: {id: eventId},
			select: {
				id: true,
				title: true,
				client: {
					select: {
						id: true,
						customerIoApiKey: true,
						customerIoSiteId: true,
						customerIoRegion: true,
						customerIoEnabled: true,
					},
				},
			},
		})
		const {client} = event
		const contact = await prisma.contact.findUnique({
			where: {clientId_email: {email, clientId: client.id}},
			select: {
				id: true,
				email: true,
				phone: true,
				birthdate: true,
				instagramHandle: true,
				description: true,
			},
		})

		const newContact = await prisma.contact.upsert({
			where: {
				id: contact?.id || '__new_contact__',
			},
			create: {
				firstName,
				lastName,
				email,
				description: description || contact?.description,
				phone: phone || contact?.phone,
				birthdate: birthdate || contact?.birthdate,
				instagramHandle: instagramHandle || contact?.instagramHandle,
				clientId: client.id,
			},
			update: {
				firstName,
				lastName,
				email,
				description: description || contact?.description,
				phone: phone || contact?.phone,
				birthdate: birthdate || contact?.birthdate,
				instagramHandle: instagramHandle || contact?.instagramHandle,
			},
			select: {
				id: true,
			},
		})

		await handleCustomFields(client.id, newContact.id, otherFields)

		const guest = await prisma.guest.upsert({
			where: {
				eventId_contactId: {
					eventId,
					contactId: newContact.id,
				},
			},
			create: {
				eventId,
				contactId: newContact.id,
				rsvp: Rsvp.YES,
			},
			update: {
				rsvp: Rsvp.YES,
			},
			select: {
				id: true,
				contact: {
					select: {
						email: true,
						firstName: true,
						lastName: true,
					},
				},
			},
		})

		const cio =
			client.customerIoApiKey &&
			client.customerIoSiteId &&
			client.customerIoRegion &&
			client.customerIoEnabled
				? new TrackClient(client.customerIoSiteId, client.customerIoApiKey, {
						region:
							client.customerIoRegion === CustomerIoRegion.EU
								? RegionEU
								: RegionUS,
					})
				: null
		cio
			?.identify(guest.id, {
				email: guest.contact.email,
				first_name: guest.contact.firstName,
				last_name: guest.contact.lastName,
			})
			.then(() => {
				cio?.track(guest.id, {
					name: 'rsvp',
					data: {
						event_id: event.id,
						event_name: event.title,
						rsvp: Rsvp.YES,
					},
				})
			})
	},
})
