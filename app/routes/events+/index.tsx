import {Link, unstable_data as data, useLoaderData} from '@remix-run/react'
import {unstable_defineLoader as defineLoader} from '@vercel/remix'
import homebgAssetUrl from '~/assets/images/home_bg.svg'
import {EventCard} from '~/components/event_card'
import {EventPanel} from '~/components/event_panel'
import {H1} from '~/components/h1'
import {AddIcon} from '~/components/icons/add_icon'
import {CalendarAddIcon} from '~/components/icons/calendar_add_icon'
import {Logo} from '~/components/icons/logo'
import {buttonVariants} from '~/components/ui/button'
import log_queue from '~/queues/log_queue'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, getLocaleFromRequest, isEmpty} from '~/utils/misc'

export const loader = defineLoader(async ({request}) => {
	await log_queue.enqueue('hello world')
	const {client} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const events = await prisma.event.findMany({
		where: {clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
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

	return data({events, locale})
})

export default function Events() {
	const {events, locale} = useLoaderData<typeof loader>()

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
					<h1 className="text-3xl md:text-6xl text-center">
						Welcome to Localista
					</h1>
					<p className="text-xl md:text-2xl max-w-lg text-center">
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
		<div className="flex flex-col h-full text-h1">
			<div className="flex items-center justify-between mb-10">
				<div className="sm:flex-auto">
					<H1>Events</H1>
				</div>

				<Link to="./new" className={buttonVariants({variant: 'primary'})}>
					<span className="hidden sm:inline">Add event</span>
					<span className="sm:hidden">
						<div className="sr-only">add event</div>
						<AddIcon />
					</span>
				</Link>
			</div>
			<div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
				{events.map(event => (
					<EventCard key={event.id} event={event} locale={locale} />
				))}
			</div>

			<EventPanel />
		</div>
	)
}
