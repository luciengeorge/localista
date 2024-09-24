import {CheckmarkBadge01Icon, type HugeiconsProps} from '@hugeicons/react'
import {Form} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {icons, type loader as settingsLoader} from '~/routes/settings+/index'
import {cn, useIsPending} from '~/utils/misc'
import {ProviderNameSchema} from './provider_connection_form'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Card, CardContent, CardHeader} from './ui/card'

type LoaderReturnType = ReturnType<typeof settingsLoader>

export function Connection({
	connection,
}: {
	connection: Awaited<
		ReturnType<Awaited<LoaderReturnType>['json']>
	>['connections'][0]
}) {
	const providerName = ProviderNameSchema.parse(connection.providerName)
	const Icon = icons[providerName] as React.ComponentType<
		| React.SVGProps<SVGSVGElement>
		| React.FC<Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
	>
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<Card>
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
							Connected{' '}
							<CheckmarkBadge01Icon className="size-4 fill-emerald-600 text-white" />
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="flex items-center justify-end">
				<Form method="post" action={`/auth/${connection.providerName}/delete`}>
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
}
