import {Link, json, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {PinIcon} from '~/components/icons/pin_icon'
import {useRouteData} from '~/hooks/use_route_data'
import {type loader as eventLoader} from '~/routes/events+/$id'
import {formatAddress} from '~/utils/event_address'
import {cn} from '~/utils/misc'

type LoaderReturnType = ReturnType<typeof eventLoader>
export type AwaitedLoaderReturnType = Awaited<
	ReturnType<Awaited<LoaderReturnType>['json']>
>

export async function loader() {
	return json({
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
	})
}

export default function EventDetails() {
	const data = useRouteData<AwaitedLoaderReturnType>('routes/events+/$id')
	const {apiKey} = useLoaderData<typeof loader>()
	const event = data?.event
	const [imageLoaded, setImageLoaded] = useState(false)
	const [mapLoaded, setMapLoaded] = useState(false)

	if (!event) return null

	const geocoded = event.address?.latitude && event.address?.longitude
	const address = event.address ? formatAddress(event.address) : null

	return (
		<div className="grid md:grid-cols-2 gap-10 relative">
			<div className="flex flex-col gap-4 justify-between">
				{event.image?.variants[0]?.url ? (
					<div className="w-full h-[500px] rounded-lg relative before:contents[''] before:absolute before:inset-0 before:z-10 before:w-full before:h-full before:bg-gradient-to-t before:from-black/40 before:to-black/40 before:rounded-lg">
						<img
							src={event.image.variants[0].url}
							alt={event.title}
							onLoad={() => setImageLoaded(true)}
							loading="lazy"
							className={cn(
								'w-full h-full object-cover object-center rounded-lg',
								{
									'animate-bg-pulse': !imageLoaded,
								},
							)}
						/>
					</div>
				) : (
					<div className="h-[500px] w-full bg-primary-300 rounded-lg  flex items-center justify-center">
						<LocalistaEnvelope className="size-1/4" />
					</div>
				)}
				<div className="border border-secondary-900 rounded-md py-2 px-3 bg-secondary-50 flex flex-col gap-5">
					<h3>Description</h3>
					<div
						className="prose prose-body lg:prose-xl [&>p]:leading-6 [&>p]:text-justify"
						dangerouslySetInnerHTML={{
							__html: event.description || 'No description provided',
						}}
					/>
				</div>
			</div>
			<div>
				{address ? (
					<div className="flex flex-col gap-3">
						<iframe
							name="google-map"
							title="google-map"
							className={cn('w-full h-[500px] sticky rounded-md', {
								'animate-bg-pulse': !mapLoaded,
							})}
							style={{border: 0}}
							loading="lazy"
							onLoad={() => setMapLoaded(true)}
							allowFullScreen
							referrerPolicy="no-referrer-when-downgrade"
							src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}`}
						/>
						<div className="group">
							{address ? (
								<Link
									target="_blank"
									className="group-hover:text-primary flex items-center gap-3"
									to={
										geocoded
											? `https://maps.google.com/?ll=${event.address?.latitude},${event.address?.longitude}`
											: `https://maps.google.com/?q${address}`
									}
								>
									<PinIcon className="size-5 text-secondary-900 group-hover:text-primary" />
									{address}
								</Link>
							) : (
								<p className="italic">No address provided</p>
							)}
						</div>
					</div>
				) : null}
			</div>
		</div>
	)
}
