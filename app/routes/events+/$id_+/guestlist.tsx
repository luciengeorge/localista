import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon, QrCodeIcon} from '@hugeicons/react'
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
	const {event, eventId} = useLoaderData<typeof loader>()
	function onTabChange(target: string) {
		// ....
		switch (target) {
			case 'overview':
				// navigate to guest list overview
				break
			default:
				// navigate to guest list overview
				break
		}
	}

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
				onValueChange={onTabChange}
				className="mx-aut flex flex-col gap-4 w-full"
			>
				<TabsList className="bg-background justify-start gap-10">
					<TabsTrigger
						key={'overview-tab'}
						value={'overview'}
						className="border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-semibold rounded-none outline-none"
					>
						Overview
					</TabsTrigger>
				</TabsList>
				<TabsContent value={'overview'} className="outline-none" tabIndex={-1}>
					Overview goes here
				</TabsContent>
			</Tabs>
			<Outlet />
		</div>
	)
}
