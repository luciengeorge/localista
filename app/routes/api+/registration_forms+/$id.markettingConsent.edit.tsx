import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {formatLink} from '~/utils/link'

const MarkettingConsentBoxEditSchema = z.object({
	markettingConsentUrl: z
		.string()
		.nullable()
		.optional()
		.transform(url => (url ? formatLink(url) : '')),
	markettingConsentText: z.string().nullable().optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: registrationFormId} = params
	invariantResponse(registrationFormId, 'Registration form ID is required', {
		status: 400,
	})
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: MarkettingConsentBoxEditSchema,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					description: 'Failed to update consent url',
				}),
			},
		)
	}

	const {markettingConsentUrl, markettingConsentText} = submission.value

	await prisma.registrationForm
		.update({
			where: {
				id: registrationFormId,
				event: {clientId},
			},
			data: {
				markettingConsentUrl,
				markettingConsentText: markettingConsentUrl
					? markettingConsentText
					: null,
			},
		})
		.catch(async err => {
			throw data(
				{
					status: 'error',
					result: err.message,
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'Failed to update consent url',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Consent url updated successfully',
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Consent url updated successfully',
			}),
		},
	)
}
