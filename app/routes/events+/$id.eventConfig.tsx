import {z} from 'zod'
import {parseWithZod} from '@conform-to/zod'
import {unstable_data as data} from "@remix-run/react"
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'
import { serverOnly$ } from "vite-env-only";
import { type ActionFunctionArgs } from "@remix-run/node"
import { invariantResponse } from '@epic-web/invariant'

export interface AvailableFont {
  name: string,
  cssName: string,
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
  }
] // temp font list

const hexColorRegexp = /^#[a-zA-Z0-9]{4,6}$/
export const EventConfigSchema = z.object({
  primaryColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
  secondaryColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
  customFont: z.enum(availableFonts.map((font) => font.cssName) as [string, ...string[]])
})


export const action = serverOnly$(async function ({
	request,
	params,
}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const eventId = params.id
  invariantResponse(eventId, 'Event ID Required', {status: 400})

  console.log(formData, eventId)

	const submission = parseWithZod(formData, {
		schema: EventConfigSchema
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
	const { ...rest } = submission.value

	await prisma
		.$transaction(async () => {
			await prisma.eventConfig
				.create({
					data: {
						...rest,
            eventId
					}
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

    return { status: 200 }
})
