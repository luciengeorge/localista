import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useCallback, useEffect, useRef, useState} from 'react'
import {type loader} from '~/routes/events+/$id'
import {formatAddress} from '~/utils/event_address'
import {cn, formatDateTime} from '~/utils/misc'
import {Badge} from './badge'
import {LocalistaEnvelope} from './icons/localista_envelope'
import {AspectRatio} from './ui/aspect-ratio'
import {buttonVariants} from './ui/button'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
} from './ui/sheet'

export function EventPanel() {
	const fetcher = useFetcher<typeof loader>()
	const [searchParams, setSearchParams] = useSearchParams()
	const eventId = searchParams.get('eventId')

	useEffect(() => {
		if (!eventId) {
			return
		}

		if (
			fetcher.state === 'idle' &&
			(!fetcher.data || fetcher.data.event.id !== eventId)
		) {
			fetcher.load(`/events/${eventId}`)
		}
	}, [eventId, fetcher])

	const data = fetcher.data
	const event = data?.event
	const loading =
		fetcher.state === 'loading' ||
		!event ||
		(event.id !== eventId && eventId !== null)
	const formattedAddress = event?.address ? formatAddress(event.address) : null

	const startDate = event ? toZonedTime(event.startDate, event.timezone) : null
	const endDate = event ? toZonedTime(event.endDate, event.timezone) : null
	const [imageLoaded, setImageLoaded] = useState(false)
	const aspectRatio = useRef<HTMLDivElement>(null)
	const [height, setHeight] = useState(400)

	useEffect(() => {
		function handleResize() {
			if (!aspectRatio.current) return
			setHeight(aspectRatio.current.clientHeight + 32)
		}

		handleResize()
		window.addEventListener('resize', handleResize)

		return () => {
			window.removeEventListener('resize', handleResize)
		}
	}, [])

	const onOpenChange = useCallback(
		(open: boolean) => {
			if (!open) {
				searchParams.delete('eventId')
				setSearchParams(searchParams)
			}
		},
		[searchParams, setSearchParams],
	)

	return (
		<Sheet open={Boolean(eventId)} onOpenChange={onOpenChange}>
			<SheetContent className="overflow-scroll bg-white">
				<div className="pb-1 sm:pb-6 h-full flex flex-col">
					<SheetHeader className="mt-6 px-4 sm:mt-8 sm:flex sm:items-end sm:px-6">
						<div className="sm:flex-1 w-full">
							<div className="flex items-center justify-between">
								{loading ? (
									<>
										<div className="h-5 w-48 bg-secondary-300 rounded-full animate-pulse" />
										<div className="h-5 w-10 bg-secondary-300 rounded-full animate-pulse" />
									</>
								) : (
									<>
										<h3 className="text-xl font-bold text-secondary-950 sm:text-2xl">
											{event.title}
										</h3>
										<Badge variant={event.draft ? 'default' : 'success'}>
											{event.draft ? 'Draft' : 'Live'}
										</Badge>
									</>
								)}
							</div>
							<div style={{minHeight: `${height}px`}}>
								<AspectRatio ratio={1 / 1} ref={aspectRatio}>
									{loading ? (
										<div className="h-full w-full bg-secondary-300 rounded-lg my-4 animate-pulse" />
									) : event.image?.variants[0]?.url ? (
										<img
											src={event.image.variants[0].url}
											alt={event.title}
											onLoad={() => setImageLoaded(true)}
											className={cn(
												'w-full h-full object-cover object-center my-4 rounded-lg',
												{
													'animate-bg-pulse': !imageLoaded,
												},
											)}
										/>
									) : (
										<div className="h-full w-full bg-secondary-100 rounded-lg my-4  flex items-center justify-center">
											<LocalistaEnvelope className="size-1/4" />
										</div>
									)}
								</AspectRatio>
							</div>
						</div>
					</SheetHeader>
					<div className="px-4 pb-5 pt-5 sm:px-0 sm:pt-0 grow">
						<dl className="h-full flex flex-col justify-between">
							<div className="space-y-8 px-4 sm:space-y-6 sm:px-6">
								<div>
									<dt className="text-sm font-medium text-secondary-700 sm:w-40 sm:flex-shrink-0">
										Description
									</dt>
									<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
										{loading ? (
											<div className="flex flex-col gap-2">
												<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
												<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
												<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
												<div className="h-3 w-3/4 bg-secondary-300 rounded-full animate-pulse" />
											</div>
										) : (
											<SheetDescription
												className="prose prose-body lg:prose-xl [&>p]:leading-6"
												dangerouslySetInnerHTML={{
													__html: event.description || '',
												}}
											/>
										)}
									</dd>
								</div>
								<div>
									<dt className="text-sm font-medium text-secondary-700 sm:w-40 sm:flex-shrink-0">
										Location
									</dt>
									{loading ? (
										<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
									) : formattedAddress ? (
										<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
											{formattedAddress}
										</dd>
									) : (
										<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
											Not Provided
										</dd>
									)}
								</div>
								<div>
									<dt className="text-sm font-medium text-secondary-700 sm:w-40 sm:flex-shrink-0">
										Starts at
									</dt>
									{loading ? (
										<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
									) : startDate ? (
										<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
											<time dateTime={format(startDate, 'yyyy-MM-dd HH:mm')}>
												{formatDateTime(startDate)}
											</time>
										</dd>
									) : (
										<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
											Not Provided
										</dd>
									)}
								</div>
								<div>
									<dt className="text-sm font-medium text-secondary-700 sm:w-40 sm:flex-shrink-0">
										Ends at
									</dt>
									{loading ? (
										<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
									) : endDate ? (
										<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
											<time dateTime={format(endDate, 'yyyy-MM-dd HH:mm')}>
												{formatDateTime(endDate)}
											</time>
										</dd>
									) : (
										<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
											Not Provided
										</dd>
									)}
								</div>
								<div>
									<dt className="text-sm font-medium text-secondary-700 sm:w-40 sm:flex-shrink-0">
										Max Capacity
									</dt>
									<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
										{loading ? (
											<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
										) : (
											<p>{event.capacity}</p>
										)}
									</dd>
								</div>
							</div>
							{event ? (
								<SheetFooter className="mt-auto">
									<dt className="text-sm font-medium text-secondary-700 sm:w-40 sm:flex-shrink-0">
										<p className="sr-only">View event details</p>
									</dt>
									<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2 flex justify-end">
										<Link
											prefetch="intent"
											to={`/events/${event.id}`}
											className={buttonVariants({
												variant: 'primary',
											})}
										>
											View event details
										</Link>
									</dd>
								</SheetFooter>
							) : null}
						</dl>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	)
}
