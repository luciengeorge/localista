import coverAssetUrl from '@/assets/images/cover.png?url'
import globalStylesheetUrl from '@/assets/stylesheets/global.css?url'
import tableAssetUrl from '@/assets/stylesheets/table.css?url'
import tailwindStylesheetUrl from '@/assets/stylesheets/tailwind.css?url'
import {Error} from '@/components/error.tsx'
import {GeneralErrorBoundary} from '@/components/general-error-boundary'
import {ShowToast} from '@/components/show_toast.tsx'
import {getUser} from '@/utils/auth/auth.server'
import {csrf} from '@/utils/cookies/csrf.server.ts'
import {getToast} from '@/utils/cookies/toast.server.ts'
import {getEnv} from '@/utils/env.server.ts'
import {HEALTHCHECK_PATH} from '@/utils/misc/misc'
import {honeypot} from '@/utils/web-http/honeypot.server'
import {type Client} from '@prisma/client'
import {setUser} from '@sentry/react-router'
import {NuqsAdapter} from 'nuqs/adapters/react-router/v7'
import posthogClient from 'posthog-js'
import {useEffect} from 'react'
import {IntlProvider} from 'react-intl'
import {Outlet, data, redirect, useLoaderData, useLocation} from 'react-router'
import {AuthenticityTokenProvider} from 'remix-utils/csrf/react'
import {getClientIPAddress} from 'remix-utils/get-client-ip-address'
import {HoneypotProvider} from 'remix-utils/honeypot/react'
import {type Route} from './+types/root'
import {BreakpointDebugger} from './components/breakpoint_debugger'
import {Document} from './components/document'
import {MainLayout} from './components/main-layout'
import {TooltipProvider} from './components/ui/tooltip'
import {useCurrentBreakpoint} from './hooks/use-breakpoint'
import {TouchProvider} from './providers/touch-provider'
import {EVENT_PATH_REGEX} from './routes/events+/$id+/route'
import {EVENTS_INDEX_PATH_REGEX} from './routes/events+/index'
import {EVENT_PUBLIC_PATH_REGEX} from './routes/events+/p.$id+'
import {getHints} from './utils/client/client-hints'
import {getClient} from './utils/client/client.server'
import {getNavbarCookieValue} from './utils/cookies/navbar.server'
import {prisma} from './utils/data/db.server'
import {getFontStyleTagContents} from './utils/misc/fonts'
import {
	getLocaleFromRequest,
	isBotUserAgent,
} from './utils/web-http/request.server'
import {combineHeaders} from './utils/web-http/web'

export const links: Route.LinksFunction = () => {
	return [
		{
			rel: 'apple-touch-icon',
			sizes: '180x180',
			href: '/apple-touch-icon.png',
		},
		{
			rel: 'icon',
			sizes: '96x96',
			type: 'image/png',
			href: '/favicon-96x96.png',
		},
		{
			rel: 'shortcut icon',
			sizes: '48x48',
			href: '/favicon.ico',
		},
		{
			rel: 'icon',
			type: 'image/svg+xml',
			href: '/favicon.svg',
		},
		{
			rel: 'manifest',
			href: '/site.webmanifest',
			crossOrigin: 'use-credentials',
		} as const,
		{
			rel: 'mask-icon',
			href: '/safari-pinned-tab.svg',
			color: '#d25001',
		},
		{rel: 'stylesheet', href: tailwindStylesheetUrl},
		{
			rel: 'stylesheet',
			href: globalStylesheetUrl,
		},
		{
			rel: 'stylesheet',
			href: tableAssetUrl,
		},
	].filter(Boolean)
}

export const meta: Route.MetaFunction = ({data}) => {
	return [
		{charSet: 'utf-8'},
		{
			name: 'viewport',
			property: 'viewport',
			content: `width=device-width, initial-scale=1${data?.isMobile ? ', maximum-scale=1, minimum-scale=1, viewport-fit=cover, height=device-height' : ''}`,
		},
		{title: data ? 'Localista' : 'Error | Localista'},
		{
			name: 'description',
			property: 'description',
			content:
				'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
		},
		{
			name: 'keywords',
			property: 'keywords',
			content:
				'Localista, CDP, AI, intelligent automation, proprietary access, data, business value, ROI, customers, events, event marketing',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: data ? 'Localista' : 'Error | Localista',
		},
		{
			name: 'og:description',
			property: 'og:description',
			content:
				'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
		},
		{
			name: 'og:image',
			property: 'og:image',
			content: coverAssetUrl,
		},
		{
			name: 'og:image:secure_url',
			property: 'og:image:secure_url',
			content: coverAssetUrl,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: data?.domain,
		},
		{
			name: 'twitter:card',
			property: 'twitter:card',
			content: 'summary_large_image',
		},
		{
			name: 'twitter:image:alt',
			property: 'twitter:image:alt',
			content: 'Localista',
		},
		{
			name: 'og:logo',
			property: 'og:logo',
			content:
				'https://framerusercontent.com/images/5bKHtW5FXcXAnTyK4t0xomsbNGs.png?scale-down-to=256',
		},
		{
			name: 'og:site_name',
			property: 'og:site_name',
			content: 'Localista',
		},
		{
			name: 'twitter:site',
			property: 'twitter:site',
			content: '@localista_club',
		},
		{
			name: 'twitter:creator',
			property: 'twitter:creator',
			content: '@localista_club',
		},
		{
			name: 'og:type',
			property: 'og:type',
			content: 'website',
		},
		{
			name: 'theme-color',
			property: 'theme-color',
			content: '#FFFFFF',
		},
		{
			name: 'msapplication-TileColor',
			property: 'msapplication-TileColor',
			content: '#d25001',
		},
		{
			name: 'fb:app_id',
			property: 'fb:app_id',
			content: '1026203992531623',
		},
		{
			name: 'apple-mobile-web-app-title',
			property: 'apple-mobile-web-app-title',
			content: 'Localista',
		},
	]
}

export async function loader({request}: Route.LoaderArgs) {
	const ENV = getEnv()

	const hints = getHints(request)

	const {user} = await getUser(request)
	const client = await getClient(request)
	const isMobile = hints.mobile

	const isBot = isBotUserAgent(
		request.headers.get('user-agent') || 'no-user-agent',
	)
	console.log('request is bot?', isBot)

	if (isBot) {
		return data({
			env: ENV,
			isBot: true,
			toast: null,
			isMobile: false,
			honeyProps: {},
			csrfToken: '',
			user: null,
			client: null,
			isPublicEventPage: false,
			isEventsIndexPage: false,
			navbarCollapsed: false,
			bodyBgColor: '',
			fontStyleTagContents: [],
			clients: [],
			locale: 'en',
			requestInfo: {hints: {}},
			domain: process.env.DOMAIN,
		})
	}

	if (client && user && process.env.NODE_ENV === 'production') {
		setUser({
			id: user.id,
			email: user.email,
			username: client.slug,
			ip_address: getClientIPAddress(request),
		})
	}

	const locale = getLocaleFromRequest(request)

	const navbarCollapsed = getNavbarCookieValue(request)
	const {toast, headers: toastHeaders} = await getToast(request)
	const [csrfToken, csrfCookieHeader] = await csrf.commitToken(request)

	const clients = user?.admin
		? prisma.client
				.findMany({
					select: {id: true, name: true},
					orderBy: {name: 'asc'},
				})
				.then(res => res)
		: new Promise<Pick<Client, 'id' | 'name'>[]>(() => [])
	const honeyProps = honeypot.getInputProps()

	try {
		const url = new URL(request.url)
		const path = url.pathname
		const subdomain = url.hostname.split('.')[0]
		const searchParams = url.searchParams

		const eventPathMatch = path.match(EVENT_PATH_REGEX)
		const eventPublicMatch = path.match(EVENT_PUBLIC_PATH_REGEX)
		const eventsIndexMatch = path.match(EVENTS_INDEX_PATH_REGEX)

		const isPublicEventPage = Boolean(eventPublicMatch)
		const isEventsIndexPage = Boolean(eventsIndexMatch)

		const pathWithSearchParams = [path, searchParams.toString()]
			.filter(Boolean)
			.join('?')
		if (
			!isPublicEventPage &&
			subdomain !== 'app' &&
			path !== HEALTHCHECK_PATH &&
			process.env.NODE_ENV === 'production'
		) {
			if (subdomain === 'blog') {
				return redirect(`${process.env.BLOG_DOMAIN}${pathWithSearchParams}`)
			}
			return redirect(`${process.env.DOMAIN}${pathWithSearchParams}`)
		}

		const eventId =
			eventPathMatch?.groups!['eventId'] ??
			eventPublicMatch?.groups!['eventId'] ??
			''

		let bodyBgColor = ''
		let fontStyleTagContents: string[] = []
		if (eventId) {
			const eventConfig = await prisma.eventConfig.findFirst({where: {eventId}})
			if (eventConfig) {
				const fontNames = [eventConfig.font]
					.map(fontName => fontName?.split('#')?.[0])
					.filter((fontName): fontName is string => Boolean(fontName))

				const fonts = await prisma.fontInfo.findMany({
					where: {family: {in: fontNames}},
				})

				fontStyleTagContents = await Promise.all(
					fonts.map(font => getFontStyleTagContents(font)),
				)
				bodyBgColor = eventPublicMatch ? eventConfig.bgColor : ''
			}
		}

		return data(
			{
				env: ENV,
				isBot,
				toast,
				isMobile,
				honeyProps: {
					...honeyProps,
				},
				csrfToken,
				user,
				client,
				isPublicEventPage,
				isEventsIndexPage,
				navbarCollapsed,
				bodyBgColor,
				fontStyleTagContents,
				clients,
				locale,
				requestInfo: {
					hints,
				},
				domain: process.env.DOMAIN,
			},
			{
				headers: combineHeaders(
					csrfCookieHeader ? {'set-cookie': csrfCookieHeader} : null,
					toastHeaders,
				),
			},
		)
	} catch (error) {
		if (error instanceof TypeError) {
			if (process.env.NODE_ENV === 'production') {
				throw redirect(process.env.DOMAIN)
			}
			console.error('Invalid URL encountered:', request.url, error)
			throw new Response(`Invalid URL format: ${error.message}`, {status: 400})
		}
		throw error
	}
}

export function Layout({children}: {children: React.ReactNode}) {
	const {env, bodyBgColor, fontStyleTagContents, isBot} =
		useLoaderData<typeof loader>()

	return (
		<Document
			env={env}
			bodyBgColor={bodyBgColor}
			fontStyleTagContents={fontStyleTagContents}
			isBot={isBot}
		>
			{children}
		</Document>
	)
}

function App({loaderData}: {loaderData: Route.ComponentProps['loaderData']}) {
	const {env, toast, user, client} = loaderData
	const breakpoint = useCurrentBreakpoint()
	const location = useLocation()

	useEffect(() => {
		posthogClient.capture('$pageview')
	}, [location])

	useEffect(() => {
		if (user && env.MODE === 'production') {
			posthogClient.identify(user.id, {
				userId: user.id,
				email: user.email,
			})
			posthogClient.group('company', user.client?.id)
		}
	}, [client?.id, env.MODE, user])

	useEffect(() => {
		function updateVhVariable() {
			const vh = window.innerHeight * 0.01
			document.documentElement.style.setProperty('--vh', `${vh}px`)
		}

		updateVhVariable()
		window.addEventListener('resize', updateVhVariable)
		window.addEventListener('orientationchange', updateVhVariable)
		return () => {
			window.removeEventListener('resize', updateVhVariable)
			window.removeEventListener('orientationchange', updateVhVariable)
		}
	}, [])

	return (
		<>
			{toast ? <ShowToast toast={toast} /> : null}
			<MainLayout>
				<Outlet />
			</MainLayout>
			{env.MODE === 'development' && breakpoint ? (
				<BreakpointDebugger breakpoint={breakpoint} />
			) : null}
		</>
	)
}

export default function AppWithProviders({loaderData}: Route.ComponentProps) {
	return (
		<IntlProvider locale={loaderData.locale}>
			<NuqsAdapter>
				<TouchProvider>
					<TooltipProvider delayDuration={0}>
						<HoneypotProvider {...loaderData.honeyProps}>
							<AuthenticityTokenProvider token={loaderData.csrfToken}>
								<App loaderData={loaderData} />
							</AuthenticityTokenProvider>
						</HoneypotProvider>
					</TooltipProvider>
				</TouchProvider>
			</NuqsAdapter>
		</IntlProvider>
	)
}

export function ErrorBoundary() {
	return (
		<GeneralErrorBoundary
			statusHandlers={{
				400: () => (
					<Error statusCode={400}>
						<Error.Title>Bad Request</Error.Title>
						<Error.Message>
							Your request is invalid, please try again
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
				403: () => (
					<Error statusCode={403}>
						<Error.Title>Forbidden</Error.Title>
						<Error.Message>
							You don't have permission to access this page
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
				404: () => (
					<Error statusCode={404}>
						<Error.Title>Page not found</Error.Title>
						<Error.Message>
							The page you're looking for doesn't exist
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
				405: () => (
					<Error statusCode={405}>
						<Error.Title>Method not allowed</Error.Title>
						<Error.Message>
							The method you're using is not allowed for this route
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
				429: () => (
					<Error statusCode={429}>
						<Error.Title>Too many requests</Error.Title>
						<Error.Message>
							You've made too many requests, please try again later
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
				500: () => (
					<Error statusCode={500}>
						<Error.Title>Sorry, something went wrong</Error.Title>
						<Error.Message>
							We're working on getting this fixed as soon as we can
						</Error.Message>
						<Error.CTA to="/">Go back home</Error.CTA>
					</Error>
				),
			}}
			unexpectedErrorHandler={() => (
				<Error statusCode={500}>
					<Error.Title>Sorry, something went wrong</Error.Title>
					<Error.Message>
						We're working on getting this fixed as soon as we can
					</Error.Message>
					<Error.CTA to="/">Go back home</Error.CTA>
				</Error>
			)}
		/>
	)
}
