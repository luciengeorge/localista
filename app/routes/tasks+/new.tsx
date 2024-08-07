import {Status} from '@prisma/client'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'

export const TaskFormSchema = z.object({
	id: z.string().optional(),
	name: z.string(),
	dueDate: z.date(),
	status: z.nativeEnum(Status),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return json({})
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	return json({})
}
