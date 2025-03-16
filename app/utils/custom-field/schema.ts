import {CustomFieldDataType} from '@prisma/client'
import {z} from 'zod'

export const CustomFieldPossibleValueSchema = z.object({
	value: z
		.string()
		.optional()
		.refine(v => v && v.trim() !== '', {message: 'Option cannot be empty'})
		.transform(v => v as string),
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
			possibleValues: z
				.array(CustomFieldPossibleValueSchema)
				.min(1, {message: 'Select fields require at least one option.'}),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.MULTICHOICE),
			value: z.string().optional(),
			possibleValues: z
				.array(CustomFieldPossibleValueSchema)
				.min(1, {message: 'Multichoice fields require at least one option.'}),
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
				.or(z.literal(CustomFieldDataType.TEXTLARGE)),
			value: z.string().optional(),
		}),
		z.object({
			datatype: z.literal(CustomFieldDataType.PHONE),
			value: z.string().optional(),
			value_full: z.string().optional(),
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

export const CustomFieldFormFieldSchema = z.object({
	id: z.string(),
	name: z.string(),
	customFieldId: z.string(),
	customFieldData: CustomFieldFormDataSchema,
	contactCustomFieldId: z.string().optional(),
})

export const NewCustomFieldSchema = CustomFieldFormFieldSchema.pick({
	name: true,
	customFieldData: true,
}).merge(z.object({datatype: z.nativeEnum(CustomFieldDataType)}))

export const CustomFieldDataSchema = z.object({
	name: z.string(),
	datatype: z.nativeEnum(CustomFieldDataType),
	value: z.any().optional(),
})

export const CustomFieldEditSchema = z.object({
	label: z.string(),
})

export const CustomFieldDefaultSchema = z.object({
	value: z.string().optional(),
})

export const CustomFieldBooleanSchema = z.object({
	value: z.boolean().optional(),
})

export const CustomFieldMoneySchema = z.object({
	value: z.number().optional(),
	currency: z.string().optional(),
})

export const CustomFieldSelectMultiChoiceSchema = z.object({
	value: z.string().optional(),
	possibleValues: z.array(CustomFieldPossibleValueSchema),
})

export const CustomFieldDateTimeSchema = z.object({
	value: z.string().optional(),
})

export const CustomFieldNumberSchema = z.object({
	value: z.number().optional(),
})

export const CustomFieldEmailSchema = z.object({
	value: z.string().email().optional(),
})

export const CustomFieldUrlSchema = z.object({
	value: z.string().url().optional(),
})
