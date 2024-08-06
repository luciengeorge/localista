import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import homebgAssetUrl from '~/assets/images/home_bg.svg'
import {EventPanel} from '~/components/event_panel'
import {EventRow} from '~/components/event_row.tsx'
import {CalendarAddIcon} from '~/components/icons/calendar_add_icon'
import {Logo} from '~/components/icons/logo'
import {buttonVariants} from '~/components/ui/button'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, isEmpty} from '~/utils/misc'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const events = await prisma.event.findMany({
		where: {clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
			additionalLink: true,
		},
	})

	return json({events})
}

export default function Events() {
	const {events} = useLoaderData<typeof loader>()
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
			<div className="mt-8 flow-root">
				<div className="flow-root">
					<div className="inline-block min-w-full align-middle table-wrapper">
						<Table className="table-spacing w-full border-collapse">
							<TableHeader>
								<TableRow>
									<TableHead scope="col" className="th">
										Title
									</TableHead>
									<TableHead scope="col" className="th">
										Live
									</TableHead>
									<TableHead scope="col" className="th">
										Start Time
									</TableHead>
									<TableHead scope="col" className="th">
										End Time
									</TableHead>
									<TableHead scope="col" className="th">
										Timezone
									</TableHead>
									<TableHead scope="col" className="th">
										Max Capacity
									</TableHead>
									<TableHead scope="col" className="th">
										Public Guest List
									</TableHead>
									<TableHead scope="col" className="th">
										Guest List Approval
									</TableHead>
									<TableHead
										scope="col"
										className="border-b border-secondary-100 bg-secondary-100 pl sm:pr-6 lg:pr-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
									>
										<span className="sr-only">Edit</span>
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{events.map((event, index) => (
									<EventRow
										key={event.id}
										event={event}
										index={index}
										total={events.length}
										setEventId={setEventId}
									/>
								))}
							</TableBody>
						</Table>
					</div>
				</div>
			</div>

			<EventPanel eventId={eventId} setEventId={setEventId} />
		</div>
	)
}
