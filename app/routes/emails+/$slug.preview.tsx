import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, json} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {lazy, Suspense, useEffect, useState} from 'react'
import {z} from 'zod'

const SlugSchema = z.enum(['forgot_password', 'verification'])

export async function loader({request, params}: LoaderFunctionArgs) {
	if (process.env.NODE_ENV === 'production') {
		throw new Response('Not Found', {status: 404})
	}
	const slug = params.slug
	invariantResponse(slug, 'Slug is required', {status: 404})

	const slugResult = SlugSchema.parse(slug)

	return json({slug: slugResult})
}

const componentMap = {
	forgot_password: lazy(() =>
		import('~/components/emails/forgot_password_email').then(module => ({
			default: module.ForgotPasswordEmail,
		})),
	),
	verification: lazy(() =>
		import('~/components/emails/verification_email').then(module => ({
			default: module.VerificationEmail,
		})),
	),
}

function IframeContent({slug}: {slug: keyof typeof componentMap}) {
	const EmailComponent = componentMap[slug]

	return (
		<html>
			<head>
				<style>{`
					body { margin: 0; padding: 0; }
				`}</style>
			</head>
			<body>
				<Suspense fallback={<div>Loading...</div>}>
					<EmailComponent
						verificationCode="123456"
						onboardingUrl="http://localhost:3000/onboarding"
					/>
				</Suspense>
			</body>
		</html>
	)
}

export default function PreviewEmail() {
	const {slug} = useLoaderData<typeof loader>()
	const [iframeContent, setIframeContent] = useState('')

	useEffect(() => {
		const content = document.createElement('html')
		content.innerHTML = '<body></body>'
		const root = content.body
		const ReactDOMServer = require('react-dom/server')
		const iframeHtml = ReactDOMServer.renderToString(
			<IframeContent slug={slug} />,
		)
		root.innerHTML = iframeHtml
		setIframeContent(content.outerHTML)
	}, [slug])

	return (
		<div>
			<h1>Email Preview: {slug}</h1>
			<iframe
				title="Email Preview"
				srcDoc={iframeContent}
				style={{width: '100%', height: '600px', border: '1px solid #ccc'}}
			/>
		</div>
	)
}
