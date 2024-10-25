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
import {useState} from 'react'
import placeholderImage from '~/assets/images/avatar-instagram.webp'
import {H1} from '~/components/h1'
import {Button} from '~/components/ui/button'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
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

	invariantResponse(event, 'Event not found', {status: 404})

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
					image: {
						select: {
							variants: true,
						},
					},
				},
			},
		},
	})

	const mappedGuests = guests.map(guest => {
		const checkedIn = Boolean(guest.eventCheckIns[0]?.checkedIn)
		const checkedOut = Boolean(guest.eventCheckIns[0]?.checkedOut)
		return {
			...guest,
			pending: !checkedIn && !checkedOut,
			checkedIn,
			checkedOut,
		}
	})

	return {eventId, event, guests: mappedGuests}
}

export default function GuestList() {
	type LoaderDataType = Awaited<ReturnType<typeof loader>>
	type GuestType = LoaderDataType['guests'][number]

	const {event, eventId, guests} = useLoaderData<typeof loader>()
	const [focusedGuest, setFocusedGuest] = useState<GuestType | null>(null)

	const tabs = [
		{value: 'overview', label: 'Overview', guests: guests},
		{
			value: 'pending',
			label: 'Pending',
			guests: [...guests].filter(guest => guest.pending),
		},
		{
			value: 'checkedIn',
			label: 'Checked-In',
			guests: [...guests].filter(guest => guest.checkedIn),
		},
		{
			value: 'checkedOut',
			label: 'Checked-Out',
			guests: [...guests].filter(guest => guest.checkedOut),
		},
	]

	return (
		<>
			<Sheet
				open={Boolean(focusedGuest)}
				onOpenChange={open => {
					if (!open) {
						setFocusedGuest(null)
					}
				}}
			>
				<SheetContent
					className="bg-white max-h-[80vh]"
					side={'bottom'}
					overlay={false}
					forceMount={true}
				>
					{focusedGuest ? (
						<SheetHeader className="flex items-center gap-x-2">
							<img
								src={
									focusedGuest.contact.image?.variants[0]?.url ??
									placeholderImage
								}
								alt={`${focusedGuest.contact.firstName} ${focusedGuest.contact.lastName} profile`}
								className="w-[26px] h-auto aspect-square rounded-full border border-gray-500"
							/>
							<SheetTitle>{`${focusedGuest.contact.firstName} ${focusedGuest.contact.lastName}`}</SheetTitle>
						</SheetHeader>
					) : null}
				</SheetContent>
			</Sheet>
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
										<button
											key={`guest-${guest.id}`}
											onClick={() => setFocusedGuest(guest)}
											className="w-full h-fit bg-white shadow rounded-lg p-2 px-4 hover:opacity-75 transition-opacity
                               flex items-start gap-x-2"
										>
											<img
												src={
													guest.contact.image?.variants[0]?.url ??
													placeholderImage
												}
												alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
												className="w-[26px] h-auto aspect-square rounded-full border border-gray-500"
											/>
											<div className="flex items-center gap-x-2 w-full">
												<p className="text-sm w-fit">
													{`${guest.contact.firstName} ${guest.contact.lastName}`}
												</p>
												<div className="flex gap-x-1">
													{guest.pending ? (
														<TooltipProvider>
															<Tooltip>
																<TooltipTrigger asChild>
																	<UserQuestion01Icon className="w-[12px] h-auto aspect-square text-primary" />
																</TooltipTrigger>
																<TooltipContent className="shadow">
																	Pending
																</TooltipContent>
															</Tooltip>
														</TooltipProvider>
													) : null}
													{guest.checkedIn ? (
														<TooltipProvider>
															<Tooltip>
																<TooltipTrigger asChild>
																	<UserCheck02Icon className="w-[12px] h-auto aspect-square text-primary" />
																</TooltipTrigger>
																<TooltipContent className="shadow">
																	Checked-In
																</TooltipContent>
															</Tooltip>
														</TooltipProvider>
													) : null}
													{guest.checkedOut ? (
														<TooltipProvider>
															<Tooltip>
																<TooltipTrigger asChild>
																	<Logout01Icon className="w-[12px] h-auto aspect-square text-primary" />
																</TooltipTrigger>
																<TooltipContent className="shadow">
																	Checked-Out
																</TooltipContent>
															</Tooltip>
														</TooltipProvider>
													) : null}
												</div>
											</div>
										</button>
									))}
								</div>
							) : (
								<p
									className="w-full rounded-lg p-2 mx-auto border border-secondary
                        text-xl text-secondary  text-center font-medium opacity-50"
								>
									{tab.value === 'overview'
										? 'No guests found'
										: `0 guests ${tab.label.toLowerCase()}`}
								</p>
							)}
						</TabsContent>
					))}
				</Tabs>
				<Outlet />
			</div>
		</>
	)
}
