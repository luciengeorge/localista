import {invariantResponse} from '@epic-web/invariant'
import {Form, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	ProviderConnectionForm,
	providerNames,
} from '~/components/provider_connection_form.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {Button} from '~/components/ui/button.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, useIsPending} from '~/utils/misc'

import {CheckBadgeIcon} from '@heroicons/react/24/solid'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {H1} from '~/components/h1'
import {EmailIcon} from '~/components/icons/email_icon'
import {InstgramIcon} from '~/components/icons/instagram_icon'
import {LinkedinIcon} from '~/components/icons/linkedin_icon'
import {TelegramIcon} from '~/components/icons/telegram_icon'
import {WhatsappIcon} from '~/components/icons/whatsapp_icon'
import {Card, CardContent, CardHeader} from '~/components/ui/card'
import {InstagramApi} from '~/utils/instagram/api.server'

const icons = {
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

	const connection = await prisma.connection.findUnique({
		where: {id: 'cm02ndvc60003c3524w61y4da'},
		select: {accessToken: true},
	})
	const api = new InstagramApi(connection!.accessToken)
	const response = await api.getUserInfo()
	console.log(response)

	return {connections, missingProviders}
})

export default function SettingsIndex() {
	const {connections, missingProviders} = useLoaderData<typeof loader>()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	return (
		<>
			<H1 className="mb-10">Integrations</H1>
			<div className="grid md:grid-cols-2 gap-10">
				{connections.map(connection => {
					// @ts-ignore
					const Icon = icons[connection.providerName] as React.ComponentType<
						React.SVGProps<SVGSVGElement>
					>
					return (
						<Card key={connection.id}>
							<CardHeader>
								<div className="flex items-center gap-3">
									<div
										className={cn({
											'bg-red-500 rounded-full size-12 flex items-center justify-center':
												connection.providerName === 'email',
										})}
									>
										<Icon
											className={cn(
												connection.providerName === 'email'
													? 'size-8'
													: 'size-12',
											)}
										/>
									</div>
									<div>
										<h3 className="text-lg font-semibold">
											{connection.providerName}
										</h3>
										<p className="text-sm text-emerald-600 flex items-center gap-1">
											Connected <CheckBadgeIcon className="size-4" />
										</p>
									</div>
								</div>
							</CardHeader>
							<CardContent className="flex items-center justify-end">
								<Form
									method="post"
									action={`/integrations/${connection.providerName}`}
								>
									<AuthenticityTokenInput />
									<HoneypotInputs />
									<Button
										type="submit"
										className="button flex gap-3 items-center"
										variant="linkDestructive"
										disabled={isPending}
									>
										Disconnect <Spinner active={isLoading} />
									</Button>
								</Form>
							</CardContent>
						</Card>
					)
				})}
				{missingProviders.map(providerName => {
					// @ts-ignore
					const Icon = icons[providerName] as React.ComponentType<
						React.SVGProps<SVGSVGElement>
					>
					return (
						<Card key={providerName}>
							<CardHeader>
								<div className="flex items-center gap-3">
									<div>
										<Icon className={cn('size-12')} />
									</div>
									<div>
										<h3 className="text-lg font-semibold">{providerName}</h3>
										<p className="text-sm text-gray-500 flex items-center gap-1">
											Not Connected
										</p>
									</div>
								</div>
							</CardHeader>
							<CardContent className="flex items-center justify-end">
								<ProviderConnectionForm
									providerName={providerName}
									type="Connect"
								/>
							</CardContent>
						</Card>
					)
				})}
			</div>
		</>
	)
}
