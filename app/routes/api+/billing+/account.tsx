import {invariantResponse} from '@epic-web/invariant'
import {data, redirect} from 'react-router'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {stripe} from '~/utils/stripe/stripe.server'
import {getReferrerRoute} from '~/utils/web-http/web'
import type {Route} from './+types/account'

export async function loader({request}: Route.LoaderArgs) {
	const referrer = getReferrerRoute(request)
	return redirect(safeRedirect(referrer))
}

export async function action({request}: Route.ActionArgs) {
	const {client} = await requireUser(request)
	await validatePostRequest(request)
	const referrer = getReferrerRoute(request)

	try {
		const account = client.stripeAccount?.stripeId
			? await stripe.accounts.retrieve(client.stripeAccount.stripeId)
			: await stripe.accounts.create({
					metadata: {
						clientId: client.id,
					},
				})
		if (!client.stripeAccount?.stripeId) {
			await prisma.stripeAccount.create({
				data: {
					clientId: client.id,
					stripeId: account.id,
					chargesEnabled: account.charges_enabled,
					detailsSubmitted: account.details_submitted,
				},
			})
		}
		const stripeAccountId = client.stripeAccount?.stripeId || account?.id
		invariantResponse(stripeAccountId, 'Stripe account ID is required', {
			status: 400,
		})
		const accountLink = await stripe.accountLinks.create({
			account: stripeAccountId,
			refresh_url: `${process.env.DOMAIN}${referrer}?stripe_account=${stripeAccountId}`,
			return_url: `${process.env.DOMAIN}${referrer}?stripe_account=${stripeAccountId}`,
			type: 'account_onboarding',
		})
		return redirect(accountLink.url)
	} catch {
		return data(
			{
				status: 'error',
				message: 'Failed to create Stripe account',
			} as const,
			{
				status: 500,
				headers: await createToastHeaders({
					title: 'Failed to create Stripe account',
					description: 'Please try again',
					status: 'error',
				}),
			},
		)
	}
}
