import {parseWithZod} from '@conform-to/zod'
import {CustomFieldDataType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {camelCase, capitalCase} from 'change-case'
import {isValidPhoneNumber} from 'react-phone-number-input'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {mapCustomFieldData} from '~/utils/custom_field/custom_field'
import {NewCustomFieldSchema} from '~/utils/custom_field/schema'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	throw redirect('/contacts')
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: NewCustomFieldSchema.transform(async (data, ctx) => {
			console.log(data)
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
					path: ['label'],
					message: 'A column with this name already exists.',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}

			switch (customFieldData.datatype) {
				case CustomFieldDataType.MONEY: {
					if (customFieldData.value && !customFieldData.currency) {
						ctx.addIssue({
							path: ['customFieldData', 'currency'],
							message: 'Currency is required for money fields.',
							code: z.ZodIssueCode.custom,
						})
						return z.NEVER
					}
					if (
						customFieldData.value !== 0 &&
						!customFieldData.value &&
						customFieldData.currency
					) {
						ctx.addIssue({
							path: ['customFieldData', 'value'],
							message: 'Default value is required for money fields.',
							code: z.ZodIssueCode.custom,
						})
						return z.NEVER
					}
					break
				}
				case CustomFieldDataType.SELECT: {
					if (
						customFieldData.possibleValues &&
						customFieldData.possibleValues.length < 1
					) {
						ctx.addIssue({
							path: ['customFieldData', 'possibleValues'],
							message: 'Select fields require at least one possible value.',
							code: z.ZodIssueCode.custom,
						})
						return z.NEVER
					}
					if (
						customFieldData.value &&
						!customFieldData.possibleValues?.find(
							pv => pv.value === customFieldData.value,
						)
					) {
						ctx.addIssue({
							path: ['customFieldData', 'value'],
							message: 'The default value must be one of the possible values.',
							code: z.ZodIssueCode.custom,
						})
						return z.NEVER
					}
					break
				}
				case CustomFieldDataType.PHONE: {
					if (
						customFieldData.value &&
						(!customFieldData.value_full ||
							!isValidPhoneNumber(customFieldData.value_full))
					) {
						ctx.addIssue({
							path: ['customFieldData', 'value'],
							message: 'Invalid phone number',
							code: z.ZodIssueCode.custom,
						})
						return z.NEVER
					}
				}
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
		console.log(submission.reply())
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
