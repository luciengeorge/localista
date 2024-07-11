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
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'

export const CustomFieldFormSchema = z.object({
	label: z.string(),
	defaultData: z.string().or(z.number()).optional(),
	datatype: z.nativeEnum(CustomFieldDataType),
	currency: z.string().optional(),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	throw redirect('/contacts')
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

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
					path: ['label'],
					message: 'A column with this name already exists.',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			return {
				datatype: data.datatype,
				defaultData: {
					value: data.defaultData,
					...(data.currency ? {currency: data.currency} : {}),
				},
				label: capitalCase(data.label),
				name: camelCase(data.label),
				type: CustomFieldType.CONTACT,
				clientId: client.id,
			}
		}),
		async: true,
	})

	console.log(submission)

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

	return json(
		{
			status: 'success',
			result: submission.reply({
				resetForm: true,
			}),
		} as const,
		{
			status: 201,
			headers: await createToastHeaders({
				status: 'success',
				title: 'New column created',
				description: 'The new column has been added to your contacts.',
			}),
		},
	)
}
