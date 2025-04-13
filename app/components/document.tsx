import {Links, Meta, Scripts, ScrollRestoration} from '@remix-run/react'
import {Toaster} from 'sonner'
import {useIsMobile} from '~/hooks/use-mobile'
import {useNonce} from '~/providers/nonce_provider'
import {ClientHintCheck} from '~/utils/client/client-hints'
import {GlobalLoading} from './global_loading'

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
					content={`width=device-width, initial-scale=1${isMobile ? ', maximum-scale=1, minimum-scale=1, height=device-height' : ''}`}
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
				className="min-height-100 flex flex-col justify-start relative isolate"
				style={bodyBgColor ? {backgroundColor: bodyBgColor} : {}}
			>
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
					defer
					data-domain="localista.ai"
					src="https://plausible.io/js/script.outbound-links.pageview-props.tagged-events.js"
				></script>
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
