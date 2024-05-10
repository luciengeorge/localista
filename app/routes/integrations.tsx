import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Form, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import invariant from 'tiny-invariant'
import {
	ProviderConnectionForm,
	providerNames,
} from '~/components/provider_connection_form'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {prisma} from '~/utils/db.server'
import {useIsPending} from '~/utils/misc'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)
	invariant(client, 'Client not found')

	const connections = await prisma.connection.findMany({
		where: {clientId: client.id},
		select: {providerName: true},
	})
	const missingProviders = providerNames.filter(
		providerName => !connections.some(c => c.providerName === providerName),
	)

	return json({connections, missingProviders})
}

export default function Integrations() {
	const {connections, missingProviders} = useLoaderData<typeof loader>()
	const isPending = useIsPending()
	return (
		<div className="container">
			<h1 className="mb-3">Integrations</h1>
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
							<SubmitButton
								type="submit"
								className="button flex gap-3 items-center"
							>
								Disconnect <Spinner active={isPending} />
							</SubmitButton>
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
		</div>
	)
}
