import {json, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'

const ContactSchema = z.object({
	firstName: z.string(),
	lastName: z.string(),
	email: z.string().email(),
	phone: z.string().optional(),
	mobilePhone: z.string().optional(),
	birthdate: z.string().optional(),
	photoUrl: z.string().optional(),
	instagramHandle: z.string().optional(),
	description: z.string().optional(),
})

const RowSchema = z.array(ContactSchema)

export async function action({request}: ActionFunctionArgs) {
	const body = await request.json()
	const rows = RowSchema.parse(body.rows)

	return json({rows})
}
