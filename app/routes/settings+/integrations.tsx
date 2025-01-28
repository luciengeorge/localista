import {Mail02Icon} from '@hugeicons/react'
import type {Connection as ConnectionSchema} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {Connection} from '~/components/connection'
import {H1} from '~/components/h1'
import {CustomerIoIcon} from '~/components/icons/customer_io_icon'
import {HubspotIcon} from '~/components/icons/hubspot_icon'
import {InstagramIcon} from '~/components/icons/instagram_icon'
import {LinkedinIcon} from '~/components/icons/linkedin_icon'
import {SalesforceIcon} from '~/components/icons/salesforce_icon'
import {TelegramIcon} from '~/components/icons/telegram_icon'
import {WhatsappIcon} from '~/components/icons/whatsapp_icon'
import {MissingProvider} from '~/components/missing_provider'
import {
	CUSTOMER_IO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	providerNames,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {unified} from '~/utils/unified.server'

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

export const meta: MetaFunction<typeof loader> = ({matches}) => {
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

export async function loader({request}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)
	const clientWithCustomerIo = await prisma.client.findUnique({
		where: {id: client.id},
		select: {
			id: true,
			customerIoApiKey: true,
			customerIoRegion: true,
			customerIoSiteId: true,
			customerIoEnabled: true,
		},
	})
	let connectionsFiltered: ConnectionSchema[]

	const connections = await prisma.connection.findMany({
		where: {userId: user.id},
		select: {providerName: true, id: true, providerId: true},
	})

	try {
		connectionsFiltered = (
			await Promise.all(
				connections.map(async connection => {
					if (
						connection.providerName === SALESFORCE_PROVIDER_NAME ||
						connection.providerName === HUBSPOT_PROVIDER_NAME
					) {
						if (
							(
								await unified.connection.getUnifiedConnection({
									id: connection.providerId,
								})
							).lastUnhealthyAt
						) {
							return false
						}
					}
					return connection
				}),
			)
		).filter(item => item) as ConnectionSchema[]
	} catch (error) {
		connectionsFiltered = connections.filter(connection =>
			connection.providerName === SALESFORCE_PROVIDER_NAME ||
			connection.providerName === HUBSPOT_PROVIDER_NAME
				? false
				: true,
		)
	}
	console.log(connectionsFiltered)

	let missingProviders = providerNames.filter(providerName => {
		return !connectionsFiltered.some(c => {
			if (
				c.providerName === SALESFORCE_PROVIDER_NAME ||
				c.providerName === HUBSPOT_PROVIDER_NAME
			) {
				if (
					providerName === SALESFORCE_PROVIDER_NAME ||
					providerName === HUBSPOT_PROVIDER_NAME
				)
					return true
			}
			return c.providerName === providerName
		})
	})
	const emailAccount = await prisma.emailAccount.findUnique({
		where: {
			userId: user.id,
		},
		select: {id: true, state: true},
	})
	if (clientWithCustomerIo?.customerIoEnabled) {
		missingProviders = missingProviders.filter(
			p => p !== CUSTOMER_IO_PROVIDER_NAME,
		)
	}

	if (emailAccount?.id) {
		missingProviders = missingProviders.filter(p => p !== EMAIL_PROVIDER_NAME)
	}

	if (connections.length) {
		missingProviders = connectionsFiltered
			.filter(
				connection =>
					connection.providerName === SALESFORCE_PROVIDER_NAME ||
					connection.providerName === HUBSPOT_PROVIDER_NAME,
			)
			.reduce((prev, next) => {
				prev.splice(
					prev.findIndex(item =>
						next.providerName === SALESFORCE_PROVIDER_NAME
							? item === HUBSPOT_PROVIDER_NAME
							: item === SALESFORCE_PROVIDER_NAME,
					),
					1,
				)

				return prev
			}, missingProviders)
	}

	return {
		clientWithCustomerIo,
		connections: [
			...connectionsFiltered,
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
		],
		missingProviders,
	}
}

export default function SettingsIndex() {
	const {connections, missingProviders} = useLoaderData<typeof loader>()

	return (
		<div className="w-full">
			<H1>Integrations</H1>
			<div className="flex flex-col w-full gap-3">
				{connections.map(connection => (
					<Connection key={connection.id} connection={connection} />
				))}
				{missingProviders.map(providerName => (
					<MissingProvider key={providerName} provider={providerName} />
				))}
			</div>
		</div>
	)
}
