import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {
	deleteFromCloudflare,
	uploadToCloudflare,
} from '~/utils/providers/cloudflare.server'
import {getData} from '~/utils/web-http/response.server'

export const ALLOWED_FILE_TYPES = [
	'image/png',
	'image/jpeg',
	'image/jpg',
	'image/webp',
]

const LogoUploadRouteSchema = z.object({
	logo: z.instanceof(File).optional(),
	intent: z.union([z.literal('add-change'), z.literal('remove')]),
})

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required')
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: LogoUploadRouteSchema})

	if (submission.status !== 'success') {
		console.log(submission.reply())
		return getData({status: 'error', statusCode: 400, error: submission.error})
	}

	const {logo, intent} = submission.value

	if (logo && !ALLOWED_FILE_TYPES.includes(logo.type)) {
		return getData({
			status: 'error',
			statusCode: 400,
			error: 'Invalid file type',
		})
	}

	if (!logo && intent !== 'remove') {
		return getData({
			status: 'error',
			statusCode: 400,
			error: 'File is required',
		})
	}

	const existingLogo = await prisma.eventLogo.findFirst({
		where: {eventId},
		select: {id: true, cloudflareId: true},
	})

	if (existingLogo) {
		await deleteFromCloudflare(existingLogo.cloudflareId)
		await prisma.eventLogo.delete({where: {id: existingLogo.id}})
	}

	if (intent === 'remove') {
		return getData({
			status: 'success',
			toast: {description: 'Logo removed successfully'},
		})
	} else if (logo) {
		const formData = new FormData()
		formData.append('file', logo)
		const result = await uploadToCloudflare(formData)
		const imageData = result.data?.result
		if (!imageData) {
			return getData({
				status: 'error',
				error: 'Failed to upload image',
				toast: {description: 'Failed to upload image'},
			})
		}
		const uploadedAt = new Date()
		await prisma.eventLogo.create({
			data: {
				eventId,
				cloudflareId: imageData.id,
				filename: imageData.filename,
				requiredSignedURLs: imageData.requireSignedURLs ?? false,
				uploadedAt,
				variants: {
					create: imageData.variants.map(variantUrl => ({url: variantUrl})),
				},
			},
		})

		return getData({
			status: 'success',
			toast: {description: 'Logo uploaded successfully'},
		})
	}
}
