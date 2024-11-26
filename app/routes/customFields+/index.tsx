import {parseWithZod} from '@conform-to/zod'
import {CustomFieldDataType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {camelCase, capitalCase} from 'change-case'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {mapCustomFieldData} from '~/utils/misc'

export const PossibleValueSchema = z.object({
	value: z.string(),
})

export const CustomFieldFormDataSchema = z.union(
	[
		z.object({
			datatype: z.literal(CustomFieldDataType.MONEY),
			value: z.number().optional(),
			currency: z.string().optional(),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.SELECT),
			value: z.string().optional(),
			possibleValues: z.array(PossibleValueSchema),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.DATETIME),
			value: z.string().optional(),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.EMAIL),
			value: z.string().email().optional(),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.URL),
			value: z.string().url().optional(),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.NUMBER),
			value: z.number().optional(),
		}),
		z.object({
			datatype: z
				.literal(CustomFieldDataType.TEXT)
				.or(z.literal(CustomFieldDataType.PHONE)),
			value: z.string().optional(),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.BOOLEAN),
			value: z.boolean().optional(),
		}),
	],
	{
		errorMap: () => {
			return {
				message: 'Something went wrong',
			}
		},
	},
)

export const CustomFieldFormSchema = z.object({
	label: z.string(),
	datatype: z.nativeEnum(CustomFieldDataType),
	customField: CustomFieldFormDataSchema,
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
			const customFieldData = data.customField
			const label = capitalCase(data.label.trim())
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
							path: ['customField', 'currency'],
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
							path: ['customField', 'value'],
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
							path: ['customField', 'possibleValues'],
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
							path: ['customField', 'value'],
							message: 'The default value must be one of the possible values.',
							code: z.ZodIssueCode.custom,
						})
						return z.NEVER
					}
					break
				}
			}

			const defaultData = mapCustomFieldData(customFieldData)

			return {
				datatype: data.datatype,
				defaultData,
				label: capitalCase(data.label),
				name: camelCase(data.label),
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

	await prisma.customField.create({
		data: submission.value,
	})

	return data(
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
