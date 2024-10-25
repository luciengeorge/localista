import {invariantResponse} from '@epic-web/invariant'
import {
	ArrowLeft01Icon,
	Logout01Icon,
	QrCodeIcon,
	UserCheck02Icon,
	UserQuestion01Icon,
} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {H1} from '~/components/h1'
import {Button} from '~/components/ui/button'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export const meta: MetaFunction<typeof loader> = ({data}) => {
	return [
		{
			title: `${data?.event ? data.event.title + ' guestlist' : 'Not Found'} | Localista`,
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {id: true, title: true},
	})

	const guests = await prisma.guest.findMany({
		where: {eventId: eventId},
		select: {
			id: true,
			eventCheckIns: {
				where: {
					eventId: eventId,
				},
				select: {
					checkedIn: true,
					checkedOut: true,
				},
			},
			contact: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
				},
			},
		},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	return {eventId, event, guests}
}

export default function GuestList() {
	const {event, eventId, guests} = useLoaderData<typeof loader>()

	const tabs = [
		{value: 'overview', label: 'Overview', guests: guests},
		{
			value: 'checkedIn',
			label: 'Checked-In',
			guests: [...guests].filter(guest =>
				guest.eventCheckIns.some(checkIn => Boolean(checkIn.checkedIn)),
			),
		},
	]

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between mt-3">
				<Link to={`/events/${eventId}`} className="flex items-center gap-1">
					<ArrowLeft01Icon className="size-4" />
					<span>back to event</span>
				</Link>
				<div className="flex items-center justify-end gap-3">
					<TooltipProvider>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button type="button" variant="ghost">
									<QrCodeIcon className="text-primary" />
								</Button>
							</TooltipTrigger>
							<TooltipContent>Use Guest Pass Scanner</TooltipContent>
						</Tooltip>
					</TooltipProvider>
				</div>
			</div>
			<H1 className="mb-3">
				<div className="text-primary inline-block">{event.title}</div> | Guest
				List
			</H1>
			<h2 className="text-sm font-semibold !mt-2">
				View your guestlist for the event, check in guests & more
			</h2>
			<Tabs
				defaultValue={'overview'}
				className="mx-aut flex flex-col gap-4 w-full"
			>
				<TabsList className="bg-background justify-start gap-10">
					{tabs.map(tab => (
						<TabsTrigger
							key={`${tab.value}-tab`}
							value={tab.value}
							className="border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-semibold rounded-none outline-none"
						>
							{tab.label}
						</TabsTrigger>
					))}
				</TabsList>
				{tabs.map(tab => (
					<TabsContent value={tab.value} key={`${tab.value}-tab-content`}>
						{tab.guests.length > 0 ? (
							<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
								{tab.guests.map(guest => (
									<div
										key={`guest-${guest.id}`}
										className="w-full bg-white border border-secondary rounded p-2 px-4"
									>
										<p className="flex items-center gap-x-2">
											<div className="flex gap-x-1">
												{guest.eventCheckIns[0]?.checkedIn ? (
													<UserCheck02Icon className="w-[28px] h-auto aspect-square" />
												) : (
													<UserQuestion01Icon className="w-[28px] h-auto aspect-square" />
												)}
												{guest.eventCheckIns[0]?.checkedOut ? (
													<Logout01Icon className="w-[28px] h-auto aspect-square" />
												) : null}
											</div>
											<span>
												{guest.contact.firstName + ' ' + guest.contact.lastName}
											</span>
										</p>
									</div>
								))}
							</div>
						) : (
							<p
								className="w-full rounded-lg p-2 mx-auto border border-secondary
                        text-xl text-secondary  text-center font-medium opacity-50"
							>
								No guests found
							</p>
						)}
					</TabsContent>
				))}
			</Tabs>
			<Outlet />
		</div>
	)
}
