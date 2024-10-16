import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, unstable_data as data} from '@remix-run/node'
import {z} from 'zod'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders, redirectWithToast} from '~/utils/toast.server'

interface AvailableFont {
	name: string
	cssName: string
	serif: boolean
}

export const availableFonts: AvailableFont[] = [
	{
		name: 'Arial',
		cssName: 'Arial',
		serif: false,
	},
	{
		name: 'Helvetica',
		cssName: 'Helvetica',
		serif: false,
	},
	{
		name: 'Times New Roman',
		cssName: 'Times New Roman',
		serif: true,
	},
]

interface FontSize {
	name: string
	value: string
}

export const fontSizes: FontSize[] = [
	{
		name: 'small',
		value: '12px',
	},
	{
		name: 'medium',
		value: '16px',
	},
	{
		name: 'large',
		value: '20px',
	},
	{
		name: 'ok now',
		value: '30px',
	},
]

const hexColorRegexp = /^#[a-zA-Z0-9]{4,6}$/
const fontSizeRegexp = /^\d{1,3}(\.\d)?(px|rem|em)$/
export const EventConfigSchema = z.object({
	bgColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	titleColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	accentColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	textColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	btnColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
	fontSize: z.string().regex(fontSizeRegexp, 'Invalid font size format'),
	fontFamily: z.string().nullable(),
	showAttendance: z.boolean(),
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

	const {fontFamily, ...configData} = submission.value

	await prisma
		.$transaction(async () => {
			await prisma.eventConfig
				.upsert({
					where: {eventId},
					update: {
						...configData,
						fontFamily: fontFamily ?? null,
					},
					create: {
						...configData,
						fontFamily: fontFamily ?? null,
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
