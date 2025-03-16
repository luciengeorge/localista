import {parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {camelCase, capitalCase} from 'change-case'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {mapCustomFieldData} from '~/utils/custom-field/custom_field'
import {NewCustomFieldSchema} from '~/utils/custom-field/schema'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	throw redirect('/contacts')
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: NewCustomFieldSchema.transform(async (data, ctx) => {
			const customFieldData = data.customFieldData
			const label = capitalCase(data.name.trim())
			const name = camelCase(label)
			const existingCustomField = await prisma.customField.findFirst({
				where: {
					clientId: client.id,
					OR: [{label}, {name}],
				},
				select: {id: true},
			})

			if (existingCustomField) {
				ctx.addIssue({
					path: ['name'],
					message: 'A column with this name already exists.',
					code: z.ZodIssueCode.custom,
				})
			}

			const defaultData = mapCustomFieldData(customFieldData)

			return {
				datatype: data.datatype,
				defaultData,
				label: capitalCase(data.name),
				name: camelCase(data.name),
				clientId: client.id,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}

	const customField = await prisma.customField.create({
		data: submission.value,
		select: {id: true},
	})

	return data(
		{
			status: 'success',
			result: submission.reply({
				resetForm: true,
			}),
			customFieldId: customField.id,
		} as const,
		{
			status: 201,
			headers: await createToastHeaders({
				status: 'success',
				title: 'New column created',
				description: 'The new field has been added to your CRM.',
			}),
		},
	)
}
