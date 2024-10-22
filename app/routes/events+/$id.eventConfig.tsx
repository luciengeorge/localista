import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import {z} from 'zod'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

const hexColorRegexp = /^#([a-fA-F0-9]{6}|[a-fA-F0-9]{8})$/
const fontSizeValues = ['smaller', 'normal', 'larger'] as const
export const EventConfigSchema = z.object({
	titleColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	titleFont: z.string(),
	titleFontSize: z.enum(fontSizeValues),

	accentColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	accentFont: z.string(),
	accentFontSize: z.enum(fontSizeValues),

	textColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	textFont: z.string(),
	textFontSize: z.enum(fontSizeValues),

	bgColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	btnColor: z.string().regex(hexColorRegexp, 'Invalid color format'),

	showAttendance: z.string().transform(val => val === 'on'),
})

export async function action({request, params}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID Required', {status: 400})

	const submission = parseWithZod(formData, {
		schema: EventConfigSchema,
	})

	if (submission.status !== 'success') {
		return data(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const configData = submission.value

	await prisma.eventConfig
		.upsert({
			where: {eventId},
			update: {
				...configData,
			},
			create: {
				...configData,
				eventId,
			},
		})
		.catch(async e => {
			throw data(
				{status: 'error', result: submission.reply()},
				{
					status: 500,
					headers: await createToastHeaders({
						status: 'error',
						description: e.message,
						title: 'Error',
					}),
				},
			)
		})

	return await redirectWithToast(`/events/p/${eventId}`, {
		title: 'Your event configuration was successfully saved!',
		description: 'Looking good 👌',
		status: 'success',
	})
}
