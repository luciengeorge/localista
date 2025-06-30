import {Connection} from '@/components/connection'
import {EmailIcon} from '@/components/icons/email-icon'
import {InstagramIcon} from '@/components/icons/instagram_icon'
import {LinkedinIcon} from '@/components/icons/linkedin_icon'
import {StripeIcon} from '@/components/icons/stripe-icon'
import {TelegramIcon} from '@/components/icons/telegram_icon'
import WhatsAppIcon from '@/components/icons/whatsapp-icon'
import {MissingProvider} from '@/components/missing-provider'
import {
	EMAIL_PROVIDER_NAME,
	STRIPE_PROVIDER_NAME,
	providerNames,
} from '@/components/provider-connection-form'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {requireUser} from '@/utils/auth/auth.server.ts'
import {isAccountValid} from '@/utils/communication/email-engine/helpers.server'
import {ContactSchema} from '@/utils/contacts/schemas'
import {prisma} from '@/utils/data/db.server.ts'
import {Link} from 'react-router'
import {type Route} from './+types/integrations'

export const icons = {
	instagram: InstagramIcon,
	email: EmailIcon,
	whatsapp: WhatsAppIcon,
	linkedin: LinkedinIcon,
	telegram: TelegramIcon,
	stripe: StripeIcon,
}

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Integrations',
}

export const meta: Route.MetaFunction = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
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

export async function loader({request}: Route.LoaderArgs) {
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

	const connections = await prisma.connection.findMany({
		where: {
			OR: [{userId: user.id}, {clientId: client.id}],
		},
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
	const mappedCrmFields = (
		await Promise.all(
			connections.map(async connection => {
				if (!connection.providerName) return null
				const response = await prisma.mappedCrmField.findMany({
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
		.filter(item => Boolean(item))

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

	let missingProviders: (typeof providerNames)[number][] = [...providerNames]

	if (emailAccount?.id) {
		missingProviders = missingProviders.filter(p => p !== EMAIL_PROVIDER_NAME)
	}

	if (client.stripeAccount?.stripeId) {
		missingProviders = missingProviders.filter(p => p !== STRIPE_PROVIDER_NAME)
	}

	return {
		clientWithCustomerIo,
		isEmailAccountValid,
		isDefaultEmailAccountValid,
		defaultEmailAccount,
		baseFieldNames,
		customFields,
		mappedCrmFields,
		connections: [
			...(emailAccount?.id
				? [
						{
							id: emailAccount.id,
							providerName: EMAIL_PROVIDER_NAME,
							state: emailAccount.state,
						},
					]
				: []),
			...(client.stripeAccount?.stripeId
				? [
						{
							id: client.stripeAccount.stripeId,
							providerName: STRIPE_PROVIDER_NAME,
						},
					]
				: []),
		],
		missingProviders,
	}
}

export default function SettingsIndex({loaderData}: Route.ComponentProps) {
	const {
		connections,
		missingProviders,
		defaultEmailAccount,
		mappedCrmFields,
		isDefaultEmailAccountValid,
	} = loaderData

	return (
		<div className="w-full">
			<h1>Integrations</h1>
			{defaultEmailAccount && !isDefaultEmailAccountValid ? (
				<Alert variant="destructive" className="!relative my-4">
					<AlertTitle>Default email account is no longer valid</AlertTitle>
					<AlertDescription>
						Please ask the owner of the account with the email{' '}
						<span className="font-semibold">{defaultEmailAccount.email}</span>{' '}
						to reconnect their account, or change the default email account{' '}
						<Link
							to="/settings"
							className="font-body lowercase text-destructive underline hover:text-destructive-600"
						>
							here
						</Link>
					</AlertDescription>
				</Alert>
			) : null}
			<div className="flex w-full flex-col gap-3">
				{connections.map(connection => (
					<Connection
						key={connection.id}
						connection={connection}
						fieldsMapped={mappedCrmFields}
					/>
				))}
				{missingProviders.map(providerName => (
					<MissingProvider key={providerName} provider={providerName} />
				))}
			</div>
		</div>
	)
}
