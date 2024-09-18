import {Alert01Icon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {icons} from '~/routes/settings+'
import {type loader as settingsLoader} from '~/routes/settings+/index'
import {cn} from '~/utils/misc'
import {ProviderNameSchema} from './provider_connection_form'
import {buttonVariants} from './ui/button'
import {Card, CardContent, CardHeader} from './ui/card'

type LoaderReturnType = ReturnType<typeof settingsLoader>

export function MissingProvider({
	provider,
	emailAuthenticationLink,
}: {
	provider: string
	emailAuthenticationLink: Awaited<
		ReturnType<Awaited<LoaderReturnType>['json']>
	>['emailAuthenticationLink']
}) {
	const providerName = ProviderNameSchema.parse(provider)
	const Icon = icons[providerName] as React.ComponentType<
		React.SVGProps<SVGSVGElement>
	>
	if (provider === 'email' && !emailAuthenticationLink.url) {
		return null
	}

	return (
		<Card className="justify-between flex flex-col">
			<CardHeader>
				<div className="flex items-center gap-3">
					<div
						className={cn({
							'bg-red-500 rounded-full size-12 flex items-center justify-center':
								providerName === 'email',
						})}
					>
						<Icon
							className={cn(providerName === 'email' ? 'size-8' : 'size-12')}
						/>
					</div>
					<div>
						<h3 className="text-lg font-semibold">{providerName}</h3>
						<p className="text-sm text-gray-500 flex items-center gap-1">
							Not Connected <Alert01Icon className="size-4 " />
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="flex items-center justify-end">
				{provider === 'email' ? (
					<Link
						to={emailAuthenticationLink.url!}
						className={buttonVariants({variant: 'primary'})}
					>
						Connect with email
					</Link>
				) : (
					<div className="h-9 px-4 py-2 flex items-center justify-center">
						<span className="italic text-gray-400">Coming soon...</span>
					</div>
					// <ProviderConnectionForm providerName={providerName} type="Connect" />
				)}
			</CardContent>
		</Card>
	)
}
