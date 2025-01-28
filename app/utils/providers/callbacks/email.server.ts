import {setAppsignalError} from '~/utils/appsignal.server'
import {type CurrentUser} from '~/utils/auth.server'
import {
	destroyRedirectToHeader,
	getRedirectCookieValue,
} from '~/utils/cookies/redirect-cookie.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {fetchAccount} from '~/utils/email_engine/helpers.server'

export async function handleEmailCallback({
	request,
	user,
	clientId,
}: {
	request: Request
	user: CurrentUser
	clientId: string
}) {
	const url = new URL(request.url)
	const params = url.searchParams
	const accountId = params.get('account')
	const account = accountId ? await fetchAccount(accountId) : null
	const redirectTo = getRedirectCookieValue(request)
	const searchParams = redirectTo ? new URLSearchParams({redirectTo}) : null
	if (!account) {
		throw await redirectWithToast(
			['/settings', searchParams?.toString()].filter(Boolean).join('?'),
			{
				status: 'error',
				title: 'Email account connection failed',
				description: 'Please try again',
			},
		)
	}

	const existingEmailAccount = await prisma.emailAccount.findUnique({
		where: {
			userId_email: {
				userId: user.id,
				email: account.email,
			},
		},
		select: {id: true},
	})
	if (existingEmailAccount) {
		throw await redirectWithToast(
			['/settings', searchParams?.toString()].filter(Boolean).join('?'),
			{
				status: 'error',
				title: 'Email account already connected',
				description: 'Please try again',
			},
		)
	}

	const emailAccount = await prisma.emailAccount
		.create({
			data: {
				accountId: account.account,
				email: account.email,
				type: account.type,
				userId: user.id,
				state: account.state,
			},
			select: {
				id: true,
			},
		})
		.catch(async e => {
			setAppsignalError(e)
			throw await redirectWithToast(
				['/settings', searchParams?.toString()].filter(Boolean).join('?'),
				{
					status: 'error',
					title: 'Email account connection failed',
					description: 'Please try again',
				},
			)
		})
	const client = await prisma.client.findUnique({
		where: {
			id: clientId,
		},
		select: {
			defaultEmailAccount: {
				select: {id: true},
			},
		},
	})
	if (client && !client.defaultEmailAccount?.id) {
		await prisma.client.update({
			where: {id: clientId},
			data: {
				defaultEmailAccountId: emailAccount.id,
			},
		})
	}

	return await redirectWithToast(
		redirectTo ?? '/settings',
		{
			status: 'success',
			title: 'Email account connected',
			description: `You can now use ${account.email} to send emails`,
		},
		{
			headers: {
				'set-cookie': destroyRedirectToHeader,
			},
		},
	)
}
