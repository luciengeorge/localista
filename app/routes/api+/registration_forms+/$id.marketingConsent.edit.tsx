import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {addProtocolToLink} from '~/utils/web-http/web'
import type {Route} from './+types/$id'

const MarketingConsentBoxEditSchema = z.object({
	marketingConsentUrl: z
		.string()
		.nullable()
		.optional()
		.transform(url => (url ? addProtocolToLink(url) : '')),
	marketingConsentText: z.string().nullable().optional(),
	marketingConsentRequired: z.string().transform(val => val === 'on'),
})

export async function action({request, params}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: registrationFormId} = params
	invariantResponse(registrationFormId, 'Registration form ID is required', {
		status: 400,
	})
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: MarketingConsentBoxEditSchema,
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

	const {marketingConsentUrl, marketingConsentText, marketingConsentRequired} =
		submission.value

	await prisma.registrationForm
		.update({
			where: {
				id: registrationFormId,
				event: {clientId},
			},
			data: {
				marketingConsentUrl,
				marketingConsentText: marketingConsentUrl ? marketingConsentText : null,
				marketingConsentRequired,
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
