import { Mail02Icon } from '@hugeicons/react'
import { type LoaderFunctionArgs, type MetaFunction } from '@remix-run/node'
import { useLoaderData } from '@remix-run/react'
import { Apideck } from '@apideck/node'
import { Connection } from '~/components/connection'
import { H1 } from '~/components/h1'
import { CustomerIoIcon } from '~/components/icons/customer_io_icon'
import { InstagramIcon } from '~/components/icons/instagram_icon'
import { LinkedinIcon } from '~/components/icons/linkedin_icon'
import { TelegramIcon } from '~/components/icons/telegram_icon'
import { WhatsappIcon } from '~/components/icons/whatsapp_icon'
import { SalesforceIcon } from '~/components/icons/salesforce_icon'
import { HubspotIcon } from '~/components/icons/hubspot_icon';
import { MissingProvider } from '~/components/missing_provider'
import {
	CUSTOMER_IO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	providerNames,
} from '~/components/provider_connection_form.tsx'
import { requireUser } from '~/utils/auth.server.ts'
import { prisma } from '~/utils/db.server.ts'
import { useState } from 'react'

export const icons = {
	instagram: InstagramIcon,
	email: Mail02Icon,
	whatsapp: WhatsappIcon,
	linkedin: LinkedinIcon,
	telegram: TelegramIcon,
	customerio: CustomerIoIcon,
	salesforce: SalesforceIcon,
	hubspot: HubspotIcon,
}

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Integrations',
}

export const meta: MetaFunction<typeof loader> = ({ matches }) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Integrations | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Integrations | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/settings/integrations`,
		},
	]
}

export async function loader({ request }: LoaderFunctionArgs) {
	const { client, user } = await requireUser(request)
	const apideck = new Apideck({ apiKey: process.env.APIDECK_API_KEY, appId: process.env.APIDECK_APP_ID, consumerId: user.id });

	const { data } = await apideck.vault.connectionsAll({ configured: true })
	console.log(data);
	const clientWithCustomerIo = await prisma.client.findUnique({
		where: { id: client.id },
		select: {
			id: true,
			customerIoApiKey: true,
			customerIoRegion: true,
			customerIoSiteId: true,
			customerIoEnabled: true,
		},
	})

	const connections = await prisma.connection.findMany({
		where: { userId: user.id },
		select: { providerName: true, id: true },
	})
	let missingProviders = providerNames.filter(
		providerName => !connections.some(c => c.providerName === providerName),
	)
	const emailAccount = await prisma.emailAccount.findUnique({
		where: {
			userId: user.id,
		},
		select: { id: true, state: true },
	})
	if (clientWithCustomerIo?.customerIoEnabled) {
		missingProviders = missingProviders.filter(
			p => p !== CUSTOMER_IO_PROVIDER_NAME,
		)
	}

	if (emailAccount?.id) {
		missingProviders = missingProviders.filter(p => p !== EMAIL_PROVIDER_NAME)
	}

	if (data.length) {
		missingProviders = missingProviders.filter(provider => {
			if (provider !== SALESFORCE_PROVIDER_NAME && provider !== HUBSPOT_PROVIDER_NAME) return true;
			return !data.some(connexion => connexion.service_id === provider && connexion.state === 'callable');
		})
	}

	const connectionsAsArray = data.map(connection => ({ id: connection.id, providerName: connection.service_id, state: connection.state })).concat([
		...connections,
		...(emailAccount?.id
			? [
				{
					id: emailAccount.id,
					providerName: EMAIL_PROVIDER_NAME,
					state: emailAccount.state,
				},
			]
			: []),
		...(clientWithCustomerIo?.customerIoEnabled
			? [
				{
					id: clientWithCustomerIo.id,
					providerName: CUSTOMER_IO_PROVIDER_NAME,
				},
			]
			: []),
	])

	return {
		clientWithCustomerIo,
		connections: connectionsAsArray,
		missingProviders,
	}
}

export default function SettingsIndex() {
	const { connections, missingProviders } = useLoaderData<typeof loader>()
	const [sessionToken, setIsSessionToken] = useState<string | null>(null);

	const onUpdateSessionToken = (value: string) => setIsSessionToken(value);

	return (
		<div className="w-full">
			<H1>Integrations</H1>
			<div className="flex flex-col w-full gap-3">
				{connections.map(connection => (
					<Connection key={connection.id} connection={connection} sessionToken={sessionToken} />
				))}
				{missingProviders.map(providerName => (
					<MissingProvider key={providerName} provider={providerName} sessionToken={sessionToken} onUpdateSessionToken={onUpdateSessionToken} />
				))}
			</div>
		</div>
	)
}
