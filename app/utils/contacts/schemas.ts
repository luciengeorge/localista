import {z} from 'zod'

export const ColumnVisibilityFormSchema = z.object({
	column: z.string(),
})
