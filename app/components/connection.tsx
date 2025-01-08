import { CheckmarkBadge01Icon, type HugeiconsProps } from '@hugeicons/react'
import { ApideckVault } from '@apideck/vault-js';
import { useSpinDelay } from 'spin-delay'
import { icons, type LoaderReturnType } from '~/routes/settings+/integrations'
import { cn, useIsPending } from '~/utils/misc'
import { Form } from './forms'
import { HUBSPOT_PROVIDER_NAME, ProviderNameSchema, SALESFORCE_PROVIDER_NAME } from './provider_connection_form'
import { Spinner } from './spinner'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader } from './ui/card'
import { useMemo } from 'react'

export function Connection({
	connection,
	sessionToken,
}: {
	connection: LoaderReturnType['connections'][number]
	sessionToken: string | null
}) {
	const providerName = ProviderNameSchema.parse(connection.providerName)
	const Icon = icons[providerName] as React.ComponentType<
		| React.SVGProps<SVGSVGElement>
		| React.FC<Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
	>
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const isProviderOauth = useMemo(() => connection.providerName === SALESFORCE_PROVIDER_NAME || connection.providerName === HUBSPOT_PROVIDER_NAME, [connection.providerName]);
	const { open } = ApideckVault;

	const onOpenModalOauth = () => {
		if (!sessionToken) return;

		const defaultVaultOptions = {
			showConsumer: true,
			unifiedApi: 'crm',
			serviceId: connection.providerName,
		};
		open({ ...defaultVaultOptions, token: sessionToken });
	};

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
				{
					isProviderOauth ? (
						<Button variant="link-destructive" onClick={onOpenModalOauth}>Disconnect</Button>
					) : (
						<Form method="POST" action={`/auth/${connection.providerName}/delete`}>
							<Button type="submit" variant="link-destructive" disabled={isPending}>
								Disconnect <Spinner active={isLoading} />
							</Button>
						</Form>
					)
				}
			</CardContent>
		</Card>
	)
}
