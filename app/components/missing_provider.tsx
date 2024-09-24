import {Alert01Icon} from '@hugeicons/react'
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
							className={cn(
								providerName === 'email' ? 'size-8 text-white' : 'size-12',
							)}
							// @ts-expect-error
							variant="solid"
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
				{providerName === 'email' ? (
					<ProviderConnectionForm providerName={providerName} type="Connect" />
				) : (
					<div className="h-9 px-4 py-2 flex items-center justify-center">
						<span className="italic text-gray-400">Coming soon...</span>
					</div>
				)}
			</CardContent>
		</Card>
	)
}
