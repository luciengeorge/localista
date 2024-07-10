import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import clsx from 'clsx'
import {isEqual, startOfDay} from 'date-fns'
import {useState} from 'react'
import {CalendarIcon} from '~/components/icons/calendar_icon'
import {ClockIcon} from '~/components/icons/clock_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {buttonVariants} from '~/components/ui/button'
import {prisma} from '~/utils/db.server'
import {formatDate, formatTime} from '~/utils/misc'
export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	const acceptLanguage = request.headers.get('accept-language')
	const locale = acceptLanguage ? acceptLanguage.split(',')[0] : 'en-US'
	invariantResponse(id, 'Invalid event ID', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			title: true,
			startDate: true,
			endDate: true,
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return json({event, locale})
}

export default function PublicEvent() {
	const {event, locale} = useLoaderData<typeof loader>()
	const startDate = startOfDay(new Date(event.startDate))
	const endDate = startOfDay(new Date(event.endDate))
	const sameDay = isEqual(startDate, endDate)
	const [imageLoaded, setImageLoaded] = useState(false)

	return (
		<div className="container">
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
					<h1 className=" text-mega absolute text-white top-1/2 left-1/2 transform-gpu -translate-x-1/2 -translate-y-1/2 z-20">
						{event.title}
					</h1>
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
				</div>
			) : (
				<div className="h-[500px] w-full bg-primary-300 rounded-lg  flex items-center justify-center">
					<LocalistaEnvelope className="size-1/4" />
				</div>
			)}
			<div className="flex items-center justify-center relative w-full z-20">
				<div className="bg-background p-8 relative -translate-y-16 rounded-full">
					<Link
						to="#"
						className={buttonVariants({
							variant: 'primary',
							size: 'xl',
							shape: 'pill',
						})}
					>
						RSVP
					</Link>
				</div>
			</div>
		</div>
	)
}
