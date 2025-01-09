import {ApideckVault} from '@apideck/vault-js'
import {CheckmarkBadge01Icon, type HugeiconsProps} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {useEffect, useMemo} from 'react'
import {useSpinDelay} from 'spin-delay'
import {type action} from '~/routes/api+/oauth+/$provider'
import {icons, type LoaderReturnType} from '~/routes/settings+/integrations'
import {cn, useIsPending} from '~/utils/misc'
import {Form} from './forms'
import {
	HUBSPOT_PROVIDER_NAME,
	ProviderNameSchema,
	SALESFORCE_PROVIDER_NAME,
} from './provider_connection_form'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Card, CardContent, CardHeader} from './ui/card'

export function Connection({
	connection,
}: {
	connection: LoaderReturnType['connections'][number]
}) {
	const providerName = ProviderNameSchema.parse(connection.providerName)
	const Icon = icons[providerName] as React.ComponentType<
		| React.SVGProps<SVGSVGElement>
		| React.FC<Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
	>

	const fetcher = useFetcher<typeof action>()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const isProviderOauth = useMemo(
		() =>
			connection.providerName === SALESFORCE_PROVIDER_NAME ||
			connection.providerName === HUBSPOT_PROVIDER_NAME,
		[connection.providerName],
	)

	const {open} = ApideckVault

	useEffect(() => {
		if (fetcher.data) {
			open({
				unifiedApi: 'crm',
				serviceId: connection.providerName,
				token: fetcher.data.session_token,
				showConsumer: true,
				onClose: () => fetcher.load(`/api/oauth/${connection.providerName}`),
			})
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetcher.data])

	return (
		<Card className="flex items-center justify-between">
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
									? 'size-8 text-white'
									: 'size-12',
							)}
							// @ts-expect-error
							variant="solid"
						/>
					</div>
					<div>
						<h3 className="text-lg font-semibold">{connection.providerName}</h3>
						<p className="text-sm text-emerald-600 flex items-center gap-1">
							Connected
							<CheckmarkBadge01Icon className="size-4 fill-emerald-600 text-white" />
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="flex items-end justify-end h-full !p-2 sm:!p-6">
				{isProviderOauth ? (
					<fetcher.Form
						method="POST"
						action={`/api/oauth/${connection.providerName}`}
					>
						<Button variant="link-destructive" type="submit">
							Disconnect
						</Button>
					</fetcher.Form>
				) : (
					<Form
						method="POST"
						action={`/auth/${connection.providerName}/delete`}
					>
						<Button
							type="submit"
							variant="link-destructive"
							disabled={isPending}
						>
							Disconnect <Spinner active={isLoading} />
						</Button>
					</Form>
				)}
			</CardContent>
		</Card>
	)
}
