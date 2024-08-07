import {
	json,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
	useLoaderData,
} from '@remix-run/react'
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
import {getUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {csrf} from '~/utils/csrf.server.ts'
import {getEnv} from '~/utils/env.server.ts'
import {honeypot} from '~/utils/honeypot.server.ts'
import {cn, combineHeaders} from '~/utils/misc'
import {getToast} from '~/utils/toast.server.ts'

export const links: LinksFunction = () => {
	return [
		{
			rel: 'alternate icon',
			type: 'image/png',
			href: '/favicons/favicon-32x32.png',
		},
		{rel: 'apple-touch-icon', href: '/favicons/apple-touch-icon.png'},
		{
			rel: 'manifest',
			href: '/site.webmanifest',
			crossOrigin: 'use-credentials',
		} as const,
		{rel: 'icon', type: 'image/svg+xml', href: '/favicons/favicon.svg'},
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
			content: 'https://www.localista.club',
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
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const ENV = getEnv()
	const user = await getUser(request)
	const {toast, headers: toastHeaders} = await getToast(request)
	const [csrfToken, csrfCookieHeader] = await csrf.commitToken(request)
	const honeyProps = honeypot.getInputProps()
	const client = await requireClient(request)
	const url = new URL(request.url)
	const path = url.pathname
	const eventPublicPath = new RegExp(/^\/events\/p\/(?<eventId>\w+)\/?$/)
	const match = path.match(eventPublicPath)
	const isPublicEventPage = Boolean(match)

	return json(
		{
			env: ENV,
			toast,
			honeyProps,
			csrfToken,
			user,
			client,
			isPublicEventPage,
		},
		{
			headers: combineHeaders(
				csrfCookieHeader ? {'set-cookie': csrfCookieHeader} : null,
				toastHeaders,
			),
		},
	)
}

function Document({
	children,
	env,
}: {
	children: React.ReactNode
	env?: Record<string, string>
}) {
	const nonce = useNonce()

	return (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<Meta />
				<Links />
			</head>
			<body className="min-h-screen flex flex-col justify-start relative isolate">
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
			</body>
		</html>
	)
}

function App() {
	const {env, toast, user, client, isPublicEventPage} =
		useLoaderData<typeof loader>()

	return (
		<Document env={env}>
			{toast ? <ShowToast toast={toast} /> : null}
			<div className="flex w-dvw">
				{!isPublicEventPage ? <Navbar user={user} /> : null}
				<div className="grow h-screen overflow-scroll">
					<main className="flex flex-col w-full h-full">
						{!isPublicEventPage ? (
							<>
								<div className="h-[92px] fixed top-0 z-30 bg-background shrink-0 w-full px-4 sm:px-6 lg:px-8 flex items-center border-b">
									<h1 className="text-secondary-950 font-bold text-4xl">
										{client.name}
									</h1>
								</div>
								<div className="h-[92px]"></div>
							</>
						) : null}

						<div className="px-4 sm:px-6 lg:px-8 py-10 grow overflow-y-scroll h-[calc(100dvh - 92px)] relative">
							<Outlet />
						</div>
					</main>
				</div>
			</div>
		</Document>
	)
}

export default function AppWithProviders() {
	const data = useLoaderData<typeof loader>()
	return (
		<HoneypotProvider {...data.honeyProps}>
			<AuthenticityTokenProvider token={data.csrfToken}>
				<App />
			</AuthenticityTokenProvider>
		</HoneypotProvider>
	)
}

export function ErrorBoundary() {
	return (
		<Document>
			<GeneralErrorBoundary
				statusHandlers={{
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
