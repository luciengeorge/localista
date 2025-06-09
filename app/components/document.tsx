import {useIsMobile} from '@/hooks/use-mobile'
import {useNonce} from '@/providers/nonce_provider'
import {Analytics} from '@vercel/analytics/react'
import {SpeedInsights} from '@vercel/speed-insights/react'
import {Links, Meta, Scripts, ScrollRestoration} from 'react-router'
import {Toaster} from 'sonner'
import {ClientHintCheck} from '../utils/client/client-hints'
import {GlobalLoading} from './global-loading'

interface DocumentProps {
	children: React.ReactNode
	env?: Record<string, string>
	bodyBgColor?: string
	fontStyleTagContents?: string[]
}

export function Document({
	children,
	env,
	bodyBgColor,
	fontStyleTagContents,
}: DocumentProps) {
	const nonce = useNonce()
	const isMobile = useIsMobile()

	return (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<meta
					name="viewport"
					property="viewport"
					content={`width=device-width, initial-scale=1${isMobile ? ', maximum-scale=1, minimum-scale=1, viewport-fit=cover, height=device-height' : ''}`}
				/>
				<ClientHintCheck nonce={nonce} />
				<Meta />
				<Links />
				{fontStyleTagContents?.map((fontStyleTagContent, index) => (
					<style
						key={`font-style-tag-${index}`}
						dangerouslySetInnerHTML={{__html: fontStyleTagContent}}
					/>
				))}
			</head>
			<body
				className="min-height-100 relative isolate flex flex-col justify-start"
				style={bodyBgColor ? {backgroundColor: bodyBgColor} : {}}
			>
				<Analytics />
				<GlobalLoading />
				<Toaster
					position="top-center"
					richColors
					closeButton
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
				<SpeedInsights />
			</body>
		</html>
	)
}
