import {
	type Client,
	type Password,
	type User,
	type Verification,
} from '@prisma/client'
import bcrypt from 'bcryptjs'
import {kebabCase} from 'change-case'
import {Authenticator} from 'remix-auth'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {type z} from 'zod'
import {CLIENT_STORAGE_KEY, clientStorage} from '../cookies/client.server.ts'
import {connectionSessionStorage} from '../cookies/connections.server.ts'
import {sessionStorage} from '../cookies/session.server.ts'
import {redirectWithToast, type ToastInput} from '../cookies/toast.server.ts'
import {prisma} from '../data/db.server.ts'
import {type ProviderUser} from '../providers/provider.ts'
import {combineHeaders, combineResponseInits} from '../web-http/web.ts'
import {type OnboardingFormSchema} from './auth-schemas.ts'

const SESSION_EXPIRATION_TIME = 1000 * 60 * 60 * 24 * 30 // 30 days
export const getSessionExpirationDate = () =>
	new Date(Date.now() + SESSION_EXPIRATION_TIME)

export const sessionKey = 'sessionId'
export const authenticator = new Authenticator<ProviderUser>(
	connectionSessionStorage,
)

export type CurrentUser = Pick<
	User,
	'id' | 'email' | 'firstName' | 'lastName'
> & {
	client: Pick<Client, 'id'>
}

// for (const [providerName, provider] of Object.entries(providers)) {
// 	authenticator.use(provider.getAuthStrategy(), providerName)
// }

export async function login({
	email,
	password,
}: {
	email: User['email']
	password: string
}) {
	const user = await verifyUserPassword({email}, password)
	if (!user) return null

	const session = await prisma.session.create({
		select: {id: true, expirationDate: true, userId: true},
		data: {
			expirationDate: getSessionExpirationDate(),
			userId: user.id,
		},
	})
	return session
}

export async function logout(
	{
		request,
		toast = {
			title: 'Goodbye!',
			description: 'You have been logged out',
			status: 'info',
		},
		redirectTo = '/login',
	}: {
		request: Request
		toast?: ToastInput
		redirectTo?: string
	},
	responseInit?: ResponseInit,
) {
	const cookieSession = await sessionStorage.getSession(
		request.headers.get('Cookie'),
	)
	const clientSession = await clientStorage.getSession(
		request.headers.get('cookie'),
	)
	const sessionId = cookieSession.get(sessionKey)
	if (sessionId) {
		void prisma.session.deleteMany({where: {id: sessionId}}).catch(() => {})
	}
	const requestUrl = new URL(request.url)
	const currentPath = requestUrl.pathname.includes('logout')
		? undefined
		: [requestUrl.pathname, requestUrl.search].filter(Boolean).join('?')
	const redirect = [
		redirectTo,
		currentPath
			? new URLSearchParams({redirectTo: currentPath}).toString()
			: undefined,
	]
		.filter(Boolean)
		.join('?')

	throw await redirectWithToast(
		safeRedirect(redirect),
		toast,
		combineResponseInits(responseInit, {
			headers: combineHeaders(
				{
					'set-cookie': await sessionStorage.destroySession(cookieSession),
				},
				{
					'set-cookie': await clientStorage.destroySession(clientSession),
				},
			),
		}),
	)
}

export async function signup({
	email,
	clientId,
	data,
	verificationId,
}: {
	data: z.infer<typeof OnboardingFormSchema>
	email: User['email']
	clientId: Client['id'] | null
	verificationId: Verification['id']
}) {
	const hashedPassword = await getPasswordHash(data.password)
	const companyName = data.companyName.trim()
	const client = clientId
		? await prisma.client.findUnique({
				where: {id: clientId},
				select: {id: true},
			})
		: await prisma.client.create({
				data: {
					name: companyName,
					slug: kebabCase(companyName),
					usage: data.usage,
					teamSize: data.teamSize,
					numberOfEvents: data.numberOfEvents,
				},
				select: {id: true},
			})
	const session = await prisma.session.create({
		data: {
			expirationDate: getSessionExpirationDate(),
			user: {
				create: {
					email,
					firstName: data.firstName,
					lastName: data.lastName,
					role: data.role,
					client: {
						connect: {
							id: client?.id,
						},
					},
					password: {
						create: {
							hash: hashedPassword,
						},
					},
				},
			},
		},
		select: {
			id: true,
			expirationDate: true,
			user: {
				select: {
					id: true,
					email: true,
					firstName: true,
					lastName: true,
				},
			},
		},
	})
	await prisma.verification.delete({
		where: {id: verificationId},
	})
	return session
}

export async function getPasswordHash(password: string) {
	const hash = await bcrypt.hash(password, 10)
	return hash
}

export async function getUserId(request: Request) {
	const cookieSession = await sessionStorage.getSession(
		request.headers.get('Cookie'),
	)
	const sessionId = cookieSession.get(sessionKey)
	if (!sessionId) {
		return null
	}
	const session = await prisma.session.findUnique({
		select: {user: {select: {id: true}}},
		where: {id: sessionId, expirationDate: {gt: new Date()}},
	})

	if (!session?.user) {
		throw await logout({request})
	}

	return session.user.id
}

export async function getUser(request: Request) {
	const userId = await getUserId(request)
	if (!userId) {
		return {user: null, client: null}
	}

	const user = await prisma.user.findUnique({
		where: {id: userId},
		select: {
			id: true,
			email: true,
			firstName: true,
			lastName: true,
			admin: true,
			client: {select: {id: true}},
		},
	})
	let client
	const clientSession = await clientStorage.getSession(
		request.headers.get('cookie'),
	)
	const clientId = clientSession.get(CLIENT_STORAGE_KEY)
	if (user?.admin && clientId) {
		client = await prisma.client.findUnique({
			where: {id: clientId},
			select: {
				id: true,
				slug: true,
				name: true,
				domains: {select: {domain: true}},
				preferences: true,
				stripeCustomerId: true,
				stripeAccount: {
					select: {
						id: true,
						stripeId: true,
						chargesEnabled: true,
						detailsSubmitted: true,
					},
				},
			},
		})
	}

	client = await prisma.client.findUnique({
		where: {id: user?.client.id},
		select: {
			id: true,
			slug: true,
			name: true,
			domains: {select: {domain: true}},
			preferences: true,
			stripeCustomerId: true,
			stripeAccount: {
				select: {
					id: true,
					stripeId: true,
					chargesEnabled: true,
					detailsSubmitted: true,
				},
			},
		},
	})

	return {user, client}
}

export async function requireUserId(
	request: Request,
	{redirectTo}: {redirectTo?: string | null} = {},
) {
	const userId = await getUserId(request)
	if (!userId) {
		const requestUrl = new URL(request.url)
		redirectTo =
			redirectTo === null
				? null
				: (redirectTo ?? `${requestUrl.pathname}${requestUrl.search}`)
		const loginParams = redirectTo ? new URLSearchParams({redirectTo}) : null
		const loginRedirect = ['/login', loginParams?.toString()]
			.filter(Boolean)
			.join('?')
		throw await redirectWithToast(loginRedirect, {
			title: 'Login required',
			description: 'Please login to continue',
			status: 'warning',
		})
	}
	return userId
}

export async function requireAnonymous(request: Request) {
	const userId = await getUserId(request)
	if (userId) {
		throw await redirectWithToast('/', {
			description: 'You are already logged in',
			status: 'info',
		})
	}
}

export async function requireUser(request: Request) {
	const userId = await requireUserId(request)
	const user = await prisma.user.findUnique({
		select: {
			id: true,
			email: true,
			firstName: true,
			lastName: true,
			admin: true,
			hubspotUserId: true,
			client: {select: {id: true}},
		},
		where: {id: userId},
	})
	if (!user) {
		throw await logout({request})
	}
	const clientSession = await clientStorage.getSession(
		request.headers.get('cookie'),
	)
	const clientId = clientSession.get(CLIENT_STORAGE_KEY)
	if (user.admin && clientId) {
		const client = await prisma.client.findUnique({
			where: {id: clientId},
			select: {
				id: true,
				slug: true,
				name: true,
				domains: {select: {domain: true}},
				preferences: true,
				stripeCustomerId: true,
				stripeAccount: {
					select: {
						id: true,
						stripeId: true,
						chargesEnabled: true,
						detailsSubmitted: true,
					},
				},
			},
		})
		if (!client) {
			throw await logout({request})
		}
		return {user, client}
	}

	const client = await prisma.client.findUnique({
		where: {id: user.client.id},
		select: {
			id: true,
			slug: true,
			name: true,
			domains: {select: {domain: true}},
			preferences: true,
			stripeCustomerId: true,
			stripeAccount: {
				select: {
					id: true,
					stripeId: true,
					chargesEnabled: true,
					detailsSubmitted: true,
				},
			},
		},
	})
	if (!client) {
		throw await logout({request})
	}

	return {user, client}
}

export async function requireAdmin(request: Request) {
	const {user, client} = await requireUser(request)
	if (!user.admin) {
		throw new Response(null, {status: 404})
	}
	return {user, client}
}

export async function resetUserPassword({
	email,
	password,
}: {
	email: User['email']
	password: string
}) {
	const hashedPassword = await getPasswordHash(password)
	await prisma.user.update({
		where: {email},
		data: {
			password: {
				update: {
					hash: hashedPassword,
				},
			},
		},
	})
}

export async function verifyUserPassword(
	where: Pick<User, 'email'> | Pick<User, 'id'>,
	password: Password['hash'],
) {
	const userWithPassword = await prisma.user.findUnique({
		where,
		select: {id: true, password: {select: {hash: true}}},
	})

	if (!userWithPassword || !userWithPassword.password) {
		return null
	}

	const isValid = await bcrypt.compare(password, userWithPassword.password.hash)

	if (!isValid) {
		return null
	}

	return {id: userWithPassword.id}
}
