import {buttonVariants} from '@/components/ui/button'
import {Card, CardContent, CardHeader} from '@/components/ui/card'
import {channels} from '@/routes/events+/$id+/communication+/route'
import {cn} from '@/utils/misc/misc'
import {Link} from 'react-router'

export async function loader() {
	return {}
}

export default function TemplatesIndex() {
	return (
		<div className="grow">
			<div className="mx-auto -mt-px w-full max-w-screen-md rounded-xl border p-6">
				<h1>Pick a channel</h1>
				<div className="flex flex-col gap-3">
					{channels.map(channel => (
						<Card
							key={channel.handle}
							className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
						>
							<CardHeader>
								<div className="flex items-center gap-3">
									<div
										className={cn({
											'flex size-12 shrink-0 items-center justify-center rounded-full bg-red-500':
												channel.handle === 'email',
										})}
									>
										<channel.Icon
											className={cn(
												'shrink-0',
												channel.handle === 'email'
													? 'size-8 text-white'
													: 'size-12',
											)}
										/>
									</div>
									<div>
										<h3 className="text-lg font-semibold">{channel.name}</h3>
										<p className="text-sm">
											Invite your guests via {channel.name}
										</p>
									</div>
								</div>
							</CardHeader>
							<CardContent className="flex items-center justify-end !p-2 sm:justify-center sm:!p-6">
								{channel.handle === 'email' ? (
									<Link
										to={`./${channel.handle}`}
										className={buttonVariants({variant: 'default'})}
										prefetch="intent"
									>
										Manage templates
									</Link>
								) : (
									<div className="flex h-9 items-center justify-center px-4 py-2">
										<span className="italic text-muted-foreground">
											Coming soon...
										</span>
									</div>
								)}
							</CardContent>
						</Card>
					))}
				</div>
			</div>
		</div>
	)
}
