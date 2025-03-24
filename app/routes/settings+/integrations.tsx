import {AlertCircleIcon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {tasks} from '@trigger.dev/sdk/v3'
import {Connection} from '~/components/connection'
import {CustomerIoIcon} from '~/components/icons/customer_io_icon'
import {EmailIcon} from '~/components/icons/email-icon'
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
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {H1} from '~/components/ui/heading'
import {ContactSchema} from '~/routes/import'
import type {fetchCrmUserId} from '~/tasks/fetch_crm_user_id'
import {requireUser} from '~/utils/auth/auth.server.ts'
import {isAccountValid} from '~/utils/communication/email-engine/helpers.server'
import {prisma} from '~/utils/data/db.server.ts'
import {oauthConnectionState} from '~/utils/oauth_connection.server'

export const icons = {
	instagram: InstagramIcon,
	email: EmailIcon,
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
	const url = new URL(request.url)
	const oauthSigninQueryParams = url.searchParams.get('oauth_status')

	if (oauthSigninQueryParams && oauthSigninQueryParams === 'signin') {
		await tasks.trigger<typeof fetchCrmUserId>(
			'fetch-crm-user-id',
			{clientId: client.id, userId: user.id},
			{
				ttl: '3m',
				queue: {name: `fetch-crm-user-id-${user.id}`},
				concurrencyKey: user.id,
			},
		)
	}

	const oauthState = await oauthConnectionState(client.id)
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

	const connections = (
		await prisma.connection.findMany({
			where: {
				OR: [{userId: user.id}, {clientId: client.id}],
			},
		})
	).filter(connection => {
		if (
			connection.providerName === SALESFORCE_PROVIDER_NAME ||
			connection.providerName === HUBSPOT_PROVIDER_NAME
		) {
			if (!oauthState) return false
			if (oauthState.status === 'error') return false
			if (oauthState.connection?.id !== connection.id) return false
			return true
		}
		return true
	})
	const baseFieldNames = Object.keys(ContactSchema.shape)
	const customFields = (
		await Promise.all(
			connections.map(async connection => {
				if (!connection.providerName) return null
				const response = await prisma.customField.findMany({
					where: {
						clientId: client.id,
					},
					select: {
						name: true,
						label: true,
					},
				})
				return {providerName: connection.providerName, fields: response}
			}),
		)
	).filter(item => item)
	const crmFieldsMapped = (
		await Promise.all(
			connections.map(async connection => {
				if (!connection.providerName) return null
				const response = await prisma.crmFieldsMapped.findMany({
					where: {
						AND: [
							{clientId: client.id},
							{
								provider: connection.providerName.toUpperCase() as
									| 'SALESFORCE'
									| 'HUBSPOT',
							},
						],
					},
				})
				return response
			}),
		)
	)
		.flat()
		.filter(item => item)

	const connectionsFiltered = connections.filter(
		connection =>
			connection.providerName === SALESFORCE_PROVIDER_NAME ||
			connection.providerName === HUBSPOT_PROVIDER_NAME,
	)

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
		select: {id: true, state: true, accountId: true},
	})
	const isEmailAccountValid = await isAccountValid(emailAccount?.accountId)
	const defaultEmailAccount = await prisma.emailAccount.findFirst({
		where: {
			client: {
				id: client.id,
			},
		},
		select: {
			accountId: true,
			email: true,
		},
	})
	const isDefaultEmailAccountValid = await isAccountValid(
		defaultEmailAccount?.accountId,
	)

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

	const hubspotConnection = connectionsFiltered.find(
		connection => connection.providerName === HUBSPOT_PROVIDER_NAME,
	)

	const meetingLinks = hubspotConnection
		? prisma.meetingLink
				.findMany({
					where: {
						userId: user.id,
						connectionId: hubspotConnection.id,
					},
					select: {
						id: true,
						link: true,
						name: true,
						event: {
							select: {
								id: true,
								title: true,
							},
						},
					},
				})
				.then(res => res)
		: Promise.resolve([])

	return {
		clientWithCustomerIo,
		isEmailAccountValid,
		isDefaultEmailAccountValid,
		defaultEmailAccount,
		meetingLinks,
		baseFieldNames,
		customFields,
		crmFieldsMapped,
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
	const {
		connections,
		missingProviders,
		meetingLinks,
		defaultEmailAccount,
		crmFieldsMapped,
		isDefaultEmailAccountValid,
	} = useLoaderData<typeof loader>()

	return (
		<div className="w-full">
			<H1>Integrations</H1>
			{defaultEmailAccount && !isDefaultEmailAccountValid ? (
				<Alert variant="destructive" className="mb-3">
					<AlertCircleIcon />
					<AlertTitle>Default email account is no longer valid</AlertTitle>
					<AlertDescription>
						Please ask the owner of the account with the email{' '}
						<span className="font-semibold">{defaultEmailAccount.email}</span>{' '}
						to reconnect their account, or change the default email account{' '}
						<Link
							to="/settings"
							className="lowercase underline font-body text-destructive hover:text-destructive-600"
						>
							here
						</Link>
					</AlertDescription>
				</Alert>
			) : null}
			<div className="flex flex-col w-full gap-3">
				{connections.map(connection => (
					<Connection
						key={connection.id}
						connection={connection}
						meetingLinks={meetingLinks}
						fieldsMapped={crmFieldsMapped}
					/>
				))}
				{missingProviders.map(providerName => (
					<MissingProvider key={providerName} provider={providerName} />
				))}
			</div>
		</div>
	)
}
