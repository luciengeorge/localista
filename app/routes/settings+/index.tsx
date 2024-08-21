import {invariantResponse} from '@epic-web/invariant'
import {useLoaderData} from '@remix-run/react'
import {providerNames} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'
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
	const {client} = await requireUser(request)
	invariantResponse(client, 'Client not found', {status: 404})

	const connections = await prisma.connection.findMany({
		where: {clientId: client.id},
		select: {providerName: true, id: true},
	})
	const missingProviders = providerNames.filter(
		providerName => !connections.some(c => c.providerName === providerName),
	)

	return {connections, missingProviders}
})

export default function SettingsIndex() {
	const {connections, missingProviders} = useLoaderData<typeof loader>()

	return (
		<>
			<H1 className="mb-10">Integrations</H1>
			<div className="grid md:grid-cols-2 gap-10">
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
