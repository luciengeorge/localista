import {Link} from '@remix-run/react'
import {buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardHeader} from '~/components/ui/card'
import {cn} from '~/utils/misc'
import {channels} from '../templates'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	return {}
})

export default function TemplatesIndex() {
	return (
		<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
			{channels.map(channel => (
				<Card key={channel.handle}>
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
										channel.handle === 'email' ? 'size-8' : 'size-12',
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
						<Link
							to={`/templates/${channel.handle}`}
							className={buttonVariants({variant: 'primary'})}
						>
							Manage templates
						</Link>
					</CardContent>
				</Card>
			))}
		</div>
	)
}
