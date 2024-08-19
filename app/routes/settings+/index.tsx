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
import {useIsPending} from '~/utils/misc'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {H1} from '~/components/h1'

export const loader = defineLoader(async ({request}) => {
	const {client} = await requireUser(request)
	invariantResponse(client, 'Client not found', {status: 404})

	const connections = await prisma.connection.findMany({
		where: {clientId: client.id},
		select: {providerName: true},
	})
	const missingProviders = providerNames.filter(
		providerName => !connections.some(c => c.providerName === providerName),
	)

	return {connections, missingProviders}
})

export default function SettingsIndex() {
	const {connections, missingProviders} = useLoaderData<typeof loader>()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	return (
		<>
			<H1 className="mb-10">Integrations</H1>
			<ul>
				{connections.map(connection => (
					<li key={connection.providerName}>
						Connected to {connection.providerName}
						<Form
							method="post"
							action={`/integrations/${connection.providerName}`}
						>
							<AuthenticityTokenInput />
							<HoneypotInputs />
							<Button
								type="submit"
								className="button flex gap-3 items-center"
								disabled={isPending}
							>
								Disconnect <Spinner active={isLoading} />
							</Button>
						</Form>
					</li>
				))}
				{missingProviders.map(providerName => (
					<li key={providerName} className="inline-block">
						<ProviderConnectionForm
							providerName={providerName}
							type="Connect"
						/>
					</li>
				))}
			</ul>
		</>
	)
}
