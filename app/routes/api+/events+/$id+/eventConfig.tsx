import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import {z} from 'zod'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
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

	showAttendance: z.string(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const eventId = params.id
	invariantResponse(eventId, 'Event ID Required', {status: 400})

	const formData = await validatePostRequest(request)
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const event = prisma.event.findFirst({
		where: {
			id: eventId,
			clientId,
		},
		select: {
			id: true,
		},
	})

	if (!event) {
		return data(
			{status: 'error', result: 'Event not found'},
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Event not found',
				}),
			},
		)
	}

	sendAppsignalError({message: 'This is a debug error'}, {formData: formData})
	console.log('recieved data', formData)
	const submission = parseWithZod(formData, {
		schema: EventConfigSchema.transform(data => {
			sendAppsignalError({message: 'This is a debug error'}, {parsedData: data})
			return {...data, showAttendance: data.showAttendance === 'on'}
		}),
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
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
			update: configData,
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

	return data(
		{status: 'success', result: submission.reply()},
		{
			status: 200,
			headers: await createToastHeaders({
				status: 'success',
				description: 'Event page has been updated. Refreshing...',
			}),
		},
	)
}
