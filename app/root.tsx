import {
	type ActionFunctionArgs,
	data,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
	redirect,
} from '@remix-run/node'
import {
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
	useFetcher,
	useLoaderData,
	useLocation,
	useRouteError,
} from '@remix-run/react'
import {captureRemixErrorBoundaryError, withSentry} from '@sentry/remix'
import {AuthenticityTokenProvider} from 'remix-utils/csrf/react'
import {HoneypotProvider} from 'remix-utils/honeypot/react'
import {Toaster} from 'sonner'
import coverAssetUrl from '~/assets/images/cover.png?url'
import fontAssetUrl from '~/assets/stylesheets/font.css?url'
import globalStylesheetUrl from '~/assets/stylesheets/global.css?url'
import tableAssetUrl from '~/assets/stylesheets/table.css?url'
import tailwindStylesheetUrl from '~/assets/stylesheets/tailwind.css?url'
import {Error} from '~/components/error.tsx'
import {GeneralErrorBoundary} from '~/components/general_error_boundary.tsx'
import {GlobalLoading} from '~/components/global_loading.tsx'
import {Navbar} from '~/components/navbar.tsx'
import {ShowToast} from '~/components/show_toast.tsx'
import {useNonce} from '~/providers/nonce_provider.ts'
import {getUser, requireUser} from '~/utils/auth.server.ts'
import {csrf} from '~/utils/csrf.server.ts'
import {getEnv} from '~/utils/env.server.ts'
import {honeypot} from '~/utils/honeypot.server.ts'
import {cn, combineHeaders} from '~/utils/misc'
import {createToastHeaders, getToast} from '~/utils/toast.server.ts'

import {parseWithZod} from '@conform-to/zod'
import type {ShouldRevalidateFunction} from '@remix-run/react'
import * as Sentry from '@sentry/browser'
import posthog from 'posthog-js'
import {useEffect} from 'react'
import {NavbarSchema} from './components/navbar_desktop'
import {useCurrentBreakpoint} from './hooks/use_breakpoint'
import {prisma} from './utils/db.server'
import {getFontStyleTagContents} from './utils/fonts'
import {validatePostRequest} from './utils/forms.server'
import {
	getCrmExpirationDate,
	navbarStorage,
	navCookieKey,
} from './utils/navbar.server'

const PROD_DOMAIN = 'https://app.localista.ai'

export const navbarFetcherKey = 'navbarExpanded'
export function useNavbarExpanded() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof action>({key: navbarFetcherKey})
	const expanded = fetcher?.formData?.get('expanded')
	if (expanded === 'true' || expanded === 'false') return expanded === 'true'

	return data.navbarExpanded || false
}

export const links: LinksFunction = () => {
	return [
		{
			rel: 'apple-touch-icon',
			sizes: '180x180',
			href: '/apple-touch-icon.png',
		},
		{
			rel: 'icon',
			sizes: '32x32',
			href: '/favicon-32x32.png',
		},
		{
			rel: 'icon',
			sizes: '16x16',
			href: '/favicon-16x16.png',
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
			href: fontAssetUrl,
		},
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

export const meta: MetaFunction<typeof loader> = ({data}) => {
	return [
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
			name: 'og:url',
			property: 'og:url',
			content: 'https://www.localista.ai',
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
			content: '#F5EDE5',
		},
		{
			name: 'msapplication-TileColor',
			property: 'msapplication-TileColor',
			content: '#d25001',
		},
		{
			name: 'viewport',
			property: 'viewport',
			content:
				'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
		},
		{
			name: 'fb:app_id',
			property: 'fb:app_id',
			content: '1026203992531623',
		},
	]
}

export const shouldRevalidate: ShouldRevalidateFunction = () => true

export async function loader({request, params}: LoaderFunctionArgs) {
	const ENV = getEnv()
	const user = await getUser(request)
	Sentry.setUser({id: user?.id, email: user?.email})
	const {toast, headers: toastHeaders} = await getToast(request)
	const [csrfToken, csrfCookieHeader] = await csrf.commitToken(request)
	const honeyProps = honeypot.getInputProps()
	const url = new URL(request.url)
	const path = url.pathname
	const subdomain = url.hostname.split('.')[0]
	const searchParams = url.searchParams
	const eventPublicPath = new RegExp(/^\/events\/p\/(?<eventId>\w+)\/?$/)
	const eventsIndexPath = new RegExp(/^\/events\/?$/)
	const eventsPublicMatch = path.match(eventPublicPath)
	const eventsIndexMatch = path.match(eventsIndexPath)
	const isPublicEventPage = Boolean(eventsPublicMatch)
	const isAuthRoute =
		path.includes('signup') ||
		path.includes('login') ||
		path.includes('reset-password') ||
		path.includes('forgot-password') ||
		path.includes('onboarding') ||
		path.includes('verify')
	const isEventsIndexPage = Boolean(eventsIndexMatch)
	const navbarSession = await navbarStorage.getSession(
		request.headers.get('cookie'),
	)
	const navbarExpanded = navbarSession.get(navCookieKey) as boolean
	const pathWithSearchParams = [path, searchParams.toString()]
		.filter(Boolean)
		.join('?')
	if (
		!isPublicEventPage &&
		subdomain !== 'app' &&
		process.env.NODE_ENV === 'production'
	) {
		throw redirect(`${PROD_DOMAIN}${pathWithSearchParams}`)
	}

	const eventId: string =
		params.id && new URL(request.url).pathname.startsWith('/events/p')
			? params.id
			: ''

	let bodyBgColor = ''
	let fontStyleTagContents: string[] = []
	if (eventId) {
		const eventConfig = await prisma.eventConfig.findFirst({where: {eventId}})
		if (eventConfig) {
			const fontNames = [
				eventConfig.titleFont,
				eventConfig.accentFont,
				eventConfig.textFont,
			]
				.filter(Boolean)
				.map(fontName => fontName.split('#')[0])

			const fonts = await prisma.fontInfo.findMany({
				where: {family: {in: fontNames}},
			})

			fontStyleTagContents = await Promise.all(
				fonts.map(font => getFontStyleTagContents(font)),
			)
			bodyBgColor = eventConfig.bgColor
		}
	}

	return data(
		{
			env: ENV,
			toast,
			honeyProps: {
				...honeyProps,
			},
			csrfToken,
			user,
			isPublicEventPage,
			isEventsIndexPage,
			navbarExpanded,
			isAuthRoute,
			bodyBgColor,
			fontStyleTagContents,
		},
		{
			headers: combineHeaders(
				csrfCookieHeader ? {'set-cookie': csrfCookieHeader} : null,
				toastHeaders,
			),
		},
	)
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: NavbarSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Something went wrong',
				}),
			},
		)
	}
	const {expanded} = submission.value
	const navbarSession = await navbarStorage.getSession(
		request.headers.get('cookie'),
	)
	navbarSession.set(navCookieKey, expanded === 'true')
	return data(
		{
			status: 'success',
			result: submission,
		} as const,
		{
			headers: {
				'set-cookie': await navbarStorage.commitSession(navbarSession, {
					expires: getCrmExpirationDate(),
				}),
			},
		},
	)
}

export function Document({
	children,
	env,
	bodyBgColor,
	fontStyleTagContents,
}: {
	children: React.ReactNode
	env?: Record<string, string>
	bodyBgColor?: string
	fontStyleTagContents?: string[]
}) {
	const nonce = useNonce()

	return (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<Meta />
				<Links />
				{fontStyleTagContents?.map((fontSyleTagContent, index) => (
					<style
						key={`font-style-tag-${index}`}
						dangerouslySetInnerHTML={{__html: fontSyleTagContent}}
					/>
				))}
			</head>
			<body
				className="min-h-dvh flex flex-col justify-start relative isolate"
				style={{backgroundColor: bodyBgColor}}
			>
				<GlobalLoading />
				<Toaster
					position="top-center"
					richColors
					closeButton
					cn={cn}
					className="toasts-wrapper"
				/>
				{children}
				<ScrollRestoration nonce={nonce} />
				<Scripts nonce={nonce} />
				<script
					nonce={nonce}
					dangerouslySetInnerHTML={{
						__html: `window.ENV = ${JSON.stringify(env)}`,
					}}
				/>
				<script
					src="https://cdn.amplitude.com/libs/analytics-browser-2.11.1-min.js.gz"
					nonce={nonce}
				/>
				<script
					src="https://cdn.amplitude.com/libs/plugin-session-replay-browser-1.6.22-min.js.gz"
					nonce={nonce}
				/>
				<script
					nonce={nonce}
					dangerouslySetInnerHTML={{
						__html: `window.amplitude.add(window.sessionReplay.plugin({sampleRate: 1}));window.amplitude.init('a5b2eb988556cf44183920d235bfbc93', {"autocapture":{"elementInteractions":true}});`,
					}}
				/>
			</body>
		</html>
	)
}

function App() {
	const {
		env,
		toast,
		user,
		isPublicEventPage,
		isEventsIndexPage,
		isAuthRoute,
		fontStyleTagContents,
		bodyBgColor,
	} = useLoaderData<typeof loader>()
	const breakpoint = useCurrentBreakpoint()
	const location = useLocation()

	useEffect(() => {
		posthog.capture('$pageview')
	}, [location])

	useEffect(() => {
		if (user && env.MODE === 'production') {
			posthog?.identify(user.id, {
				userId: user.id,
				email: user.email,
			})
			posthog?.group('company', user.client?.id)
		}
	}, [env.MODE, user])

	return (
		<Document
			env={env}
			bodyBgColor={bodyBgColor}
			fontStyleTagContents={fontStyleTagContents}
		>
			{toast ? <ShowToast toast={toast} /> : null}
			<div className="flex flex-col md:flex-row w-dvw">
				{!isPublicEventPage ? <Navbar /> : null}
				<div className="grow h-dvh overflow-scroll">
					<main
						className={cn('flex flex-col mx-auto min-h-full overflow-scroll', {
							'max-w-screen-3xl': !isEventsIndexPage,
						})}
					>
						<div
							className={cn(
								'p-4 sm:p-6 lg:p-8 relative flex flex-col grow max-h-full overflow-scroll',
								{
									'items-center justify-center': isAuthRoute,
								},
							)}
						>
							<Outlet />
						</div>
					</main>
				</div>
			</div>
			{env.MODE === 'development' && breakpoint ? (
				<div className="fixed z-[100] bottom-2 right-2 size-8 text-white bg-secondary-800 rounded-full flex items-center justify-center text-xs uppercase">
					{breakpoint}
				</div>
			) : null}
		</Document>
	)
}

function AppWithProviders() {
	const data = useLoaderData<typeof loader>()
	return (
		<HoneypotProvider {...data.honeyProps}>
			<AuthenticityTokenProvider token={data.csrfToken}>
				<App />
			</AuthenticityTokenProvider>
		</HoneypotProvider>
	)
}

export default withSentry(AppWithProviders)

export function ErrorBoundary() {
	const error = useRouteError()
	captureRemixErrorBoundaryError(error)
	return (
		<Document>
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
		</Document>
	)
}
