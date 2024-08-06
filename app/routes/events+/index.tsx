import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import homebgAssetUrl from '~/assets/images/home_bg.svg'
import {EventCard} from '~/components/event_card'
import {EventPanel} from '~/components/event_panel'
import {CalendarAddIcon} from '~/components/icons/calendar_add_icon'
import {Logo} from '~/components/icons/logo'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, getLocaleFromRequest, isEmpty} from '~/utils/misc'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const events = await prisma.event.findMany({
		where: {clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
			additionalLink: true,
		},
		include: {
			address: {
				select: {
					id: true,
					street: true,
					street2: true,
					country: true,
					state: true,
					city: true,
					postalCode: true,
				},
			},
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

	return json({events, locale})
}

export default function Events() {
	const {events, locale} = useLoaderData<typeof loader>()
	const [eventId, setEventId] = useState<string | null>(null)

	if (isEmpty(events)) {
		return (
			<>
				<div
					className="absolute inset-0 -z-10"
					style={{
						backgroundImage: `url(${homebgAssetUrl})`,
						backgroundSize: 'cover',
						backgroundPosition: 'center',
					}}
				/>
				<div className="grow flex flex-col items-center justify-center gap-10 h-full">
					<Logo className="size-28 [&>path.fill-secondary-300]:fill-primary" />
					<h1 className="text-3xl md:text-7xl text-center">
						Welcome to Localista
					</h1>
					<p className="text-xl md:text-4xl max-w-3xl text-center">
						Communicate with your guests authentically at scale.
					</p>
					<Link
						to="./new"
						className={cn(
							buttonVariants({variant: 'primary', size: 'xl'}),
							'gap-3',
						)}
					>
						<CalendarAddIcon className="mx-auto size-6" />
						Create event
					</Link>
				</div>
			</>
		)
	}

	return (
		<div className="flex flex-col h-full">
			<div className="sm:flex sm:items-center sm:justify-between">
				<div className="sm:flex-auto">
					<h2 className="heading">Events</h2>
				</div>
				<div className="mt-4 sm:mt-0 sm:flex-none">
					<Link to="./new" className={buttonVariants({variant: 'primary'})}>
						Add Event
					</Link>
				</div>
			</div>
			<div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
				{events.map(event => (
					<EventCard
						key={event.id}
						event={event}
						locale={locale}
						setEventId={setEventId}
					/>
				))}
			</div>

			<EventPanel eventId={eventId} setEventId={setEventId} />
		</div>
	)
}
