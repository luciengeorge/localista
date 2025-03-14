import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export const TagSchema = z.object({
	name: z.string(),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/contacts')
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)

	const contactId = params.id
	invariantResponse(contactId, 'Contact ID is required', {status: 400})

	const contact = await prisma.contact.findUnique({
		where: {
			id: contactId,
		},
		select: {id: true, firstName: true, lastName: true},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: TagSchema.transform(async (data, ctx) => {
			const name = data.name.trim().toLowerCase()
			const tag = await prisma.tag.findUnique({
				where: {
					clientId_name: {
						clientId: client.id,
						name: name,
					},
				},
				select: {id: true},
			})
			if (!tag) {
				return {
					name,
					tagId: '__new_tag__',
				}
			}

			const contactTag = await prisma.contactTag.findUnique({
				where: {
					tagId_contactId: {
						tagId: tag.id,
						contactId: contactId,
					},
				},
				select: {id: true},
			})
			if (contactTag) {
				ctx.addIssue({
					path: ['name'],
					message: 'Tag already exists on contact',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			return {
				name: data.name,
				tagId: tag?.id || '__new_tag__',
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				description: 'There was an error adding the tag',
				status: 'error',
			}),
		})
	}

	const tag = await prisma.tag.upsert({
		where: {id: submission.value.tagId},
		create: {
			name: submission.value.name,
			clientId: client.id,
		},
		update: {
			name: submission.value.name,
		},
	})

	await prisma.contactTag.create({
		data: {
			contactId,
			tagId: tag.id,
		},
		select: {id: true, tag: {select: {name: true}}},
	})

	return data(
		{
			status: 'success',
			result: submission.reply({resetForm: true}),
		} as const,
		{
			status: 200,
			headers: await createToastHeaders({
				title: 'Tag added',
				description: `Tag "${tag.name}" added to ${contact.firstName} ${contact.lastName}`,
				status: 'success',
			}),
		},
	)
}
