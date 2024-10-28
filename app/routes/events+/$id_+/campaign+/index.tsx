import {type LoaderFunctionArgs} from '@remix-run/node'
import {Link} from '@remix-run/react'
import {buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardHeader} from '~/components/ui/card'
import {requireUser} from '~/utils/auth.server'
import {cn} from '~/utils/misc'
import {channels} from '../campaign'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return {}
}

export default function TemplatesIndex() {
	return (
		<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
			{channels.map(channel => (
				<Card key={channel.handle} className="flex flex-col justify-between">
					<CardHeader>
						<div className="flex items-center gap-3">
							<div
								className={cn({
									'bg-red-500 rounded-full size-12 flex items-center justify-center':
										channel.handle === 'email',
								})}
							>
								<channel.Icon
									className={cn(
										channel.handle === 'email'
											? 'size-8 text-white'
											: 'size-12',
									)}
								/>
							</div>
							<div>
								<h3 className="text-lg font-semibold">{channel.name}</h3>
								<p className="text-sm">Invite your guests via {channel.name}</p>
							</div>
						</div>
					</CardHeader>
					<CardContent className="flex items-center justify-end">
						{channel.handle === 'email' ? (
							<Link
								to={`./${channel.handle}`}
								className={buttonVariants({variant: 'primary'})}
								prefetch="intent"
							>
								Manage templates
							</Link>
						) : (
							<div className="h-9 px-4 py-2 flex items-center justify-center">
								<span className="italic text-gray-400">Coming soon...</span>
							</div>
						)}
					</CardContent>
				</Card>
			))}
		</div>
	)
}
