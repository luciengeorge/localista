import {
	json,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
	isRouteErrorResponse,
	useLoaderData,
	useRouteError,
	useRouteLoaderData,
} from '@remix-run/react'
import {AuthenticityTokenProvider} from 'remix-utils/csrf/react'
import {HoneypotProvider} from 'remix-utils/honeypot/react'
import {Toaster} from 'sonner'
import faviconAssetUrl from '~/assets/images/favicon.png?url'
import fontAssetUrl from './assets/stylesheets/font.css?url'
import globalStylesheetUrl from './assets/stylesheets/global.css?url'
import tailwindStylesheetUrl from './assets/stylesheets/tailwind.css?url'
import {Error} from './components/error.tsx'
import {GeneralErrorBoundary} from './components/general_error_boundary.tsx'
import {GlobalLoading} from './components/global_loading.tsx'
import {Navbar} from './components/navbar.tsx'
import {ShowToast} from './components/show_toast.tsx'
import {useNonce} from './providers/nonce_provider.ts'
import {getUser} from './utils/auth.server.ts'
import {requireClient} from './utils/client.server.ts'
import {csrf} from './utils/csrf.server.ts'
import {getEnv} from './utils/env.server.ts'
import {honeypot} from './utils/honeypot.server.ts'
import {cn, combineHeaders} from './utils/misc.ts'
import {getToast} from './utils/toast.server.ts'

export const links: LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: tailwindStylesheetUrl,
		},
		{
			rel: 'stylesheet',
			href: globalStylesheetUrl,
		},
		{
			rel: 'stylesheet',
			href: fontAssetUrl,
		},
		{
			rel: 'icon',
			type: 'image/png',
			href: faviconAssetUrl,
		},
	].filter(Boolean)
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
	const eventPublicPath = new RegExp(/^\/events\/p\/\w+\/?$/)
	const isPublicEventPage = eventPublicPath.test(path)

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
			<div className="flex">
				<Navbar user={user} />
				<div className="grow h-screen overflow-scroll">
					<main className="flex flex-col w-full h-full">
						{user || !isPublicEventPage ? (
							<>
								<div className="h-[92px] fixed top-0 z-30 bg-background shrink-0 w-full px-4 sm:px-6 lg:px-8 flex items-center border-b">
									<h1 className="text-secondary-950 font-bold">
										{client.name}
									</h1>
								</div>
								<div className="h-[92px]"></div>
							</>
						) : null}

						<div className="px-4 sm:px-6 lg:px-8 py-10 grow overflow-y-scroll h-[calc(100dvh - 92px)]">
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
	const error = useRouteError()
	const data = useRouteLoaderData<typeof loader>('root')
	const message404 =
		isRouteErrorResponse(error) && error.data === 'client_not_found'
			? "Sorry, it looks like this account doesn't exist."
			: "Sorry, we couldn't find the page you're looking for."
	const linkText404 =
		isRouteErrorResponse(error) && error.data === 'client_not_found'
			? 'Contact us'
			: 'Go back home'
	const linkPath404 =
		isRouteErrorResponse(error) && error.data === 'client_not_found'
			? 'mailto:hello@localista.club'
			: '/'
	return (
		<HoneypotProvider {...data?.honeyProps}>
			<AuthenticityTokenProvider token={data?.csrfToken || ''}>
				<GeneralErrorBoundary
					statusHandlers={{
						403: () => (
							<Document>
								<Error statusCode={403}>
									<Error.Title>Forbidden</Error.Title>
									<Error.Message>
										You don't have permission to access this page
									</Error.Message>
									<Error.CTA to="/">Go back home</Error.CTA>
								</Error>
							</Document>
						),
						404: () => (
							<Document>
								<Error statusCode={404}>
									<Error.Title>Page not found</Error.Title>
									<Error.Message>{message404}</Error.Message>
									<Error.CTA to={linkPath404}>{linkText404}</Error.CTA>
								</Error>
							</Document>
						),
						429: () => (
							<Document>
								<Error statusCode={429}>
									<Error.Title>Too many requests</Error.Title>
									<Error.Message>
										You've made too many requests, please try again later
									</Error.Message>
									<Error.CTA to="/">Go back home</Error.CTA>
								</Error>
							</Document>
						),
						500: () => (
							<Document>
								<Error statusCode={500}>
									<Error.Title>Sorry, something went wrong</Error.Title>
									<Error.Message>
										We're working on getting this fixed as soon as we can
									</Error.Message>
									<Error.CTA to="/">Go back home</Error.CTA>
								</Error>
							</Document>
						),
					}}
				/>
			</AuthenticityTokenProvider>
		</HoneypotProvider>
	)
}
