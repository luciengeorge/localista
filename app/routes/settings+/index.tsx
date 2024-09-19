import {useLoaderData} from '@remix-run/react'
import {
	EMAIL_PROVIDER_NAME,
	providerNames,
} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'

import {unstable_defineLoader as defineLoader, json} from '@remix-run/node'
import {Connection} from '~/components/connection'
import {H1} from '~/components/h1'
import {EmailIcon} from '~/components/icons/email_icon'
import {InstgramIcon} from '~/components/icons/instagram_icon'
import {LinkedinIcon} from '~/components/icons/linkedin_icon'
import {TelegramIcon} from '~/components/icons/telegram_icon'
import {WhatsappIcon} from '~/components/icons/whatsapp_icon'
import {MissingProvider} from '~/components/missing_provider'

export const icons = {
	instagram: InstgramIcon,
	email: EmailIcon,
	whatsapp: WhatsappIcon,
	linkedin: LinkedinIcon,
	telegram: TelegramIcon,
}

export const loader = defineLoader(async ({request}) => {
	const {user} = await requireUser(request)

	const connections = await prisma.connection.findMany({
		where: {userId: user.id},
		select: {providerName: true, id: true},
	})
	const missingProviders = providerNames.filter(
		providerName => !connections.some(c => c.providerName === providerName),
	)
	const emailAccount = await prisma.emailAccount.findUnique({
		where: {
			userId: user.id,
		},
		select: {id: true},
	})
	// const emailAuthenticationLink = !emailAccount?.id
	// 	? await generateAuthenticationLink()
	// 	: {url: null}

	return json({
		connections: [
			...connections,
			...(emailAccount?.id
				? [{id: emailAccount.id, providerName: EMAIL_PROVIDER_NAME}]
				: []),
		],
		missingProviders: emailAccount?.id
			? missingProviders.filter(p => p !== EMAIL_PROVIDER_NAME)
			: missingProviders,
	})
})

export default function SettingsIndex() {
	const {connections, missingProviders} = useLoaderData<typeof loader>()

	return (
		<>
			<H1 className="mb-10">Integrations</H1>
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
				{connections.map(connection => (
					<Connection key={connection.id} connection={connection} />
				))}
				{missingProviders.map(providerName => (
					<MissingProvider key={providerName} provider={providerName} />
				))}
			</div>
		</>
	)
}
