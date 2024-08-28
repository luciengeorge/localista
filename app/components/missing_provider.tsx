import {icons} from '~/routes/settings+'
import {cn} from '~/utils/misc'
import {
	ProviderConnectionForm,
	ProviderNameSchema,
} from './provider_connection_form'
import {Card, CardContent, CardHeader} from './ui/card'

export function MissingProvider({provider}: {provider: string}) {
	const providerName = ProviderNameSchema.parse(provider)
	const Icon = icons[providerName] as React.ComponentType<
		React.SVGProps<SVGSVGElement>
	>
	return (
		<Card>
			<CardHeader>
				<div className="flex items-center gap-3">
					<div
						className={cn({
							'bg-red-500 rounded-full size-12 flex items-center justify-center':
								providerName === 'google',
						})}
					>
						<Icon
							className={cn(providerName === 'google' ? 'size-8' : 'size-12')}
						/>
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
				<ProviderConnectionForm providerName={providerName} type="Connect" />
			</CardContent>
		</Card>
	)
}
