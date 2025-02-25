import {CheckmarkBadge01Icon, type HugeiconsProps} from '@hugeicons/react'
import {useLoaderData} from '@remix-run/react'
import {useMemo} from 'react'
import {useSpinDelay} from 'spin-delay'
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '~/components/ui/alert-dialog'
import {
	icons,
	type LoaderReturnType,
	type loader as integrationsLoader,
} from '~/routes/settings+/integrations'
import {cn, useIsPending} from '~/utils/misc'
import {Form} from './forms'
import {
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	ProviderConnectionForm,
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
	const {isEmailAccountValid} = useLoaderData<typeof integrationsLoader>()
	const providerName = ProviderNameSchema.parse(connection.providerName)
	const Icon = icons[providerName] as React.ComponentType<
		| React.SVGProps<SVGSVGElement>
		| React.FC<Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
	>

	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const isProviderOauth = useMemo(
		() =>
			connection.providerName === SALESFORCE_PROVIDER_NAME ||
			connection.providerName === HUBSPOT_PROVIDER_NAME,
		[connection.providerName],
	)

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
			<CardContent className="flex items-center justify-end h-full !p-2 sm:!p-6">
				{isProviderOauth ? (
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button variant="link-destructive">
								Disconnect <Spinner active={isLoading} />
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Are you absolutely sure ?</AlertDialogTitle>
								<AlertDialogDescription>
									This action cannot be undone. you will logout all users
									connected to the same client
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Cancel</AlertDialogCancel>
								<Form
									method="post"
									action={`/api/oauth/${connection.providerName}?id=${connection.id}`}
									className="flex items-center"
								>
									<AlertDialogAction type="submit" name="intent" value="delete">
										Continue <Spinner active={isLoading} />
									</AlertDialogAction>
								</Form>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				) : (
					<>
						{!isEmailAccountValid && providerName === EMAIL_PROVIDER_NAME ? (
							<ProviderConnectionForm
								providerName={providerName}
								type="Reconnect"
							/>
						) : null}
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
					</>
				)}
			</CardContent>
		</Card>
	)
}
