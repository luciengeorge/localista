import {useIsPending} from '@/hooks/use-is-pending'
import {
	icons,
	type LoaderReturnType,
	type loader as integrationsLoader,
} from '@/routes/settings+/integrations'
import {CheckmarkBadge01Icon} from '@hugeicons/react'
import {useMemo, useState} from 'react'
import {useLoaderData} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {
	EMAIL_PROVIDER_NAME,
	ProviderConnectionForm,
	ProviderNameSchema,
	STRIPE_PROVIDER_NAME,
} from './provider-connection-form'
import {Button} from './ui/button'
import {Card, CardContent, CardHeader} from './ui/card'
export function Connection({
	connection,
	fieldsMapped,
}: {
	connection: LoaderReturnType['connections'][number]
	fieldsMapped: LoaderReturnType['mappedCrmFields']
}) {
	const {isEmailAccountValid} = useLoaderData<typeof integrationsLoader>()
	const providerName = ProviderNameSchema.parse(connection.providerName)
	const [open, setOpen] = useState(false)
	const [openDialogCrmMapping, setOpenDialogCrmMapping] =
		useState<boolean>(false)
	const Icon = icons[providerName]
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const connectionHasFieldsMapped = useMemo(
		() =>
			fieldsMapped.some(
				field => field?.provider.toLowerCase() === connection.providerName,
			),
		[connection, fieldsMapped],
	)

	return (
		<Card>
			<div className="flex items-center justify-between">
				<CardHeader>
					<div className="flex items-center gap-3">
						<Icon className="size-12 rounded-md" />
						<div>
							<h3 className="text-lg font-semibold">
								{connection.providerName}
							</h3>
							<p className="flex items-center gap-1 text-sm text-success">
								Connected
								<CheckmarkBadge01Icon className="size-4 fill-success text-white" />
							</p>
						</div>
					</div>
				</CardHeader>
				<CardContent className="flex h-full flex-wrap items-center justify-end !pt-2 sm:!pt-3 md:!pt-4 lg:!pt-6">
					{connection.providerName === STRIPE_PROVIDER_NAME ? null : (
						<>
							<ConfirmDeleteDialog
								id={connection.providerName}
								open={open}
								setOpen={setOpen}
								resource="connection"
								path={`/auth/${connection.providerName}/delete`}
								action="disconnect"
								title={`Are you sure you want to disconnect your ${connection.providerName} account?`}
								description="This action is permanent and cannot be undone. you will lose all data associated with this account."
							/>
							<Button
								type="button"
								variant="link-destructive"
								disabled={isPending}
								onClick={() => setOpen(true)}
								loading={isLoading}
							>
								Disconnect
							</Button>
						</>
					)}

					{!isEmailAccountValid && providerName === EMAIL_PROVIDER_NAME ? (
						<ProviderConnectionForm
							providerName={providerName}
							type="Reconnect"
						/>
					) : null}
				</CardContent>
			</div>
		</Card>
	)
}
