import {parseWithZod} from '@conform-to/zod'
import {CustomFieldDataType, CustomFieldType} from '@prisma/client'
import {
	json,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {camelCase, capitalCase} from 'change-case'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'

export const CustomFieldFormSchema = z.object({
	label: z.string(),
	defaultValue: z.string().optional(),
	datatype: z.nativeEnum(CustomFieldDataType),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	throw redirect('/contacts')
}

export async function action({request}: ActionFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: CustomFieldFormSchema.transform(async (data, ctx) => {
			const existingCustomField = await prisma.customField.findFirst({
				where: {
					clientId: client.id,
					OR: [{label: capitalCase(data.label)}, {name: camelCase(data.label)}],
				},
				select: {id: true},
			})

			if (existingCustomField) {
				ctx.addIssue({
					path: ['name'],
					message: 'A column with this name already exists.',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			return {
				...data,
				label: capitalCase(data.label),
				name: camelCase(data.label),
				type: CustomFieldType.CONTACT,
				clientId: client.id,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}

	await prisma.customField.create({
		data: submission.value,
	})

	return json({status: 'success', result: submission.value} as const, {
		status: 201,
	})
}
