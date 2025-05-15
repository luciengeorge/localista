import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {addProtocolToLink} from '@/utils/web-http/web'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import type {Route} from './+types/$id'

const TermsConsentBoxEditSchema = z.object({
	termsConsentUrl: z
		.string()
		.nullable()
		.optional()
		.transform(url => (url ? addProtocolToLink(url) : '')),
	termsConsentText: z.string().nullable().optional(),
	termsConsentRequired: z.string().transform(val => val === 'on'),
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

	const submission = parseWithZod(formData, {schema: TermsConsentBoxEditSchema})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					description: "Failed to update T&C's consent box",
				}),
			},
		)
	}

	const {termsConsentUrl, termsConsentText, termsConsentRequired} =
		submission.value

	await prisma.registrationForm
		.update({
			where: {
				id: registrationFormId,
				event: {clientId},
			},
			data: {
				termsConsentUrl,
				termsConsentText: termsConsentUrl ? termsConsentText : null,
				termsConsentRequired,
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
						description: "Failed to update T&C's consent box",
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: "T&C's consent box updated successfully",
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: "T&C's consent box updated successfully",
			}),
		},
	)
}
