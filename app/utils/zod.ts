import {z} from 'zod'

const LiteralSchema = z.union([z.string(), z.number(), z.boolean(), z.null()])
type Literal = z.infer<typeof LiteralSchema>
type Json = Literal | {[key: string]: Json} | Json[]
export const JsonSchema: z.ZodType<Json> = z.lazy(() =>
	z.union([LiteralSchema, z.array(JsonSchema), z.record(JsonSchema)]),
)

export const json = () => JsonSchema

export const StringToJSONSchema = z
	.string()
	.transform((str, ctx): z.infer<ReturnType<typeof json>> => {
		try {
			return JSON.parse(str)
		} catch (e) {
			ctx.addIssue({code: 'custom', message: 'Invalid JSON'})
			return z.NEVER
		}
	})
