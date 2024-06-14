import {parseWithZod} from '@conform-to/zod'
import {CustomFieldType} from '@prisma/client'
import {json, type ActionFunctionArgs} from '@remix-run/node'
import {camelCase, capitalCase} from 'change-case'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {ContactsSchema} from '~/components/contact_importer'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

const MatchesSchema = z.record(z.string(), z.string().optional())
const RowsSchema = z.array(z.record(z.string(), z.any().optional()))
const ImportContactSchema = z.object({
	rows: z.string(),
	matches: z.string(),
})

const convertRowKeys = serverOnly$(
	(
		rows: z.infer<typeof RowsSchema>,
		matches: z.infer<typeof MatchesSchema>,
	) => {
		return rows.map(row => {
			const newRow: {[key: string]: any} = {}
			for (const [header, value] of Object.entries(row)) {
				const field = matches[header]
				if (field) {
					newRow[field] = value
				} else {
					newRow[camelCase(header)] = value
				}
			}
			return newRow
		})
	},
)

export async function action({request}: ActionFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: ImportContactSchema.transform((data, ctx) => {
			const matches = JSON.parse(data.matches || '{}')
			const rows = JSON.parse(data.rows || '[]')
			const parsedMatches = MatchesSchema.safeParse(matches)
			const parsedRows = RowsSchema.safeParse(rows)
			if (!parsedMatches.success) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: parsedMatches.error.message,
					path: ['matches'],
				})
				return z.NEVER
			}
			if (!parsedRows.success) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: parsedRows.error.message,
					path: ['rows'],
				})
				return z.NEVER
			}
			const contacts = convertRowKeys!(rows, matches)
			const parsedContacts = ContactsSchema.safeParse(contacts)
			if (!parsedContacts.success) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: parsedContacts.error.message,
					path: ['rows'],
				})
				return z.NEVER
			}
			return {contacts: parsedContacts.data}
		}),
	})

	if (submission.status !== 'success') {
		return json(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {contacts} = submission.value

	prisma.$transaction(async _tx => {
		await Promise.all(
			contacts.map(async contact => {
				const {
					firstName,
					lastName,
					email,
					phone,
					mobilePhone,
					description,
					instagramHandle,
					birthdate,
					photoUrl,
					...customFields
				} = contact
				const data = {
					firstName,
					lastName,
					email,
					phone,
					mobilePhone,
					description,
					instagramHandle,
					birthdate,
					photoUrl,
					clientId: client.id,
				}

				const dbContact = await prisma.contact.upsert({
					where: {
						clientId_email: {
							clientId: client.id,
							email,
						},
					},
					create: data,
					update: data,
					select: {id: true},
				})

				await Promise.all(
					Object.entries(customFields).map(async ([key, value]) => {
						const customField = await prisma.customField.upsert({
							where: {
								clientId_type_name: {
									clientId: client.id,
									name: key,
									type: CustomFieldType.CONTACT,
								},
							},
							create: {
								clientId: client.id,
								name: key,
								type: CustomFieldType.CONTACT,
								datatype: typeof value,
								label: capitalCase(key),
							},
							update: {
								clientId: client.id,
								name: key,
								type: CustomFieldType.CONTACT,
								datatype: typeof value,
								label: capitalCase(key),
							},
							select: {id: true},
						})
						if (customField) {
							await prisma.contactCustomField.upsert({
								where: {
									customFieldId_contactId: {
										contactId: dbContact.id,
										customFieldId: customField.id,
									},
								},
								create: {
									contactId: dbContact.id,
									customFieldId: customField.id,
									value: (value as any).toString(),
								},
								update: {value: (value as any).toString()},
							})
						}
					}),
				)
			}),
		)
	})

	return await redirectWithToast('/contacts', {
		status: 'success',
		title: 'Contacts imported successfully',
		description: 'Your contacts have been imported successfully',
	})
}
