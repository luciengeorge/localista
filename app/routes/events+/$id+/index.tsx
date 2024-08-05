import {Link, json, useLoaderData} from '@remix-run/react'
import clsx from 'clsx'
import {isEqual, startOfDay} from 'date-fns'
import {useState} from 'react'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {CalendarIcon} from '~/components/icons/calendar_icon'
import {ClockIcon} from '~/components/icons/clock_icon'
import {EditIcon} from '~/components/icons/edit_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {PinIcon} from '~/components/icons/pin_icon'
import {TrashIcon} from '~/components/icons/trash_icon'
import {useRouteData} from '~/hooks/use_route_data'
import {type loader as eventLoader} from '~/routes/events+/$id'
import {formatAddress} from '~/utils/event_address'
import {formatDate, formatTime} from '~/utils/misc'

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
	const locale = data?.locale
	const [imageLoaded, setImageLoaded] = useState(false)
	const [mapLoaded, setMapLoaded] = useState(false)
	const [open, setOpen] = useState(false)

	if (!event) return null
	const startDate = startOfDay(new Date(event.startDate))
	const endDate = startOfDay(new Date(event.endDate))
	const sameDay = isEqual(startDate, endDate)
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
							className={clsx(
								'w-full h-full object-cover object-center rounded-lg',
								{
									'animate-bg-pulse': !imageLoaded,
								},
							)}
						/>
						<h2 className="text-4xl absolute text-white top-1/2 left-1/2 transform-gpu -translate-x-1/2 -translate-y-1/2 z-20">
							{event.title}
						</h2>
						<div className="absolute top-5 left-5 z-20 flex flex-col">
							<div className="flex items-center justify-start gap-3">
								<CalendarIcon className="size-5 text-white" />
								<p className="text-base text-white font-semibold">
									{sameDay
										? formatDate(event.startDate, locale)
										: `${formatDate(event.startDate, locale)} - ${formatDate(event.endDate, locale)}`}
								</p>
							</div>
							<div className="flex items-center justify-start gap-3">
								<ClockIcon className="size-5 text-white" />
								<p className="text-base text-white font-semibold">
									{formatTime(event.startDate, locale)} -{' '}
									{formatTime(event.endDate, locale)}
								</p>
							</div>
						</div>
						<div className="flex items-center justify-end gap-3 absolute top-5 right-5 z-20">
							<Link to={`/events/${event.id}/edit`} className="text-white">
								<EditIcon className="size-5 text-white" />
								<span className="sr-only">Edit {event.title}</span>
							</Link>
							<button
								type="button"
								onClick={() => setOpen(true)}
								className="p-0 flex items-center justify-center text-destructive group focus:outline-none"
							>
								<TrashIcon className="size-5 group-hover:text-destructive-600" />
								<span className="sr-only">Delete</span>
							</button>
							<ConfirmDeleteDialog
								id={event.id}
								open={open}
								setOpen={setOpen}
								resource="event"
							/>
						</div>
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
							className={clsx('w-full h-[500px] sticky rounded-md', {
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
