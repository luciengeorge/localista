import {CountAsync} from '@/components/count_async'
import {EmptyState} from '@/components/empty-state'
import {EventCard} from '@/components/event-card'
import {BroadcastIcon} from '@/components/icons/broadcast_icon'
import {EnvelopePlusIcon} from '@/components/icons/envelope_plus_icon'
import {RocketIcon} from '@/components/icons/rocket_icon'
import {buttonVariants} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {requireUser} from '@/utils/auth/auth.server'
import {prisma} from '@/utils/data/db.server'
import {cn, isEmpty} from '@/utils/misc/misc'
import {getLocaleFromRequest} from '@/utils/web-http/request.server'
import {useQueryState} from 'nuqs'
import {Link} from 'react-router'
import {z} from 'zod'
import {type Route} from './+types/index'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENTS_INDEX_PATH_REGEX = /^\/events\/?$/

const TabsSchema = z.enum(['current', 'past', 'draft', 'cancelled'])

export const meta: Route.MetaFunction = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Events | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Events | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events`,
		},
	]
}

export async function loader({request}: Route.LoaderArgs) {
	const {client} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const url = new URL(request.url)
	const tab = url.searchParams.get('tab') ?? TabsSchema.Values.current
	const currentTab = TabsSchema.parse(tab)

	const events = await prisma.event.findMany({
		where: {
			clientId: client.id,
			...(currentTab === TabsSchema.Values.cancelled
				? {cancelledAt: {not: null}}
				: currentTab === TabsSchema.Values.past
					? {endDate: {lte: new Date()}}
					: currentTab === TabsSchema.Values.current
						? {endDate: {gt: new Date()}}
						: {draft: true}),
		},
		select: {
			id: true,
			title: true,
			startDate: true,
			endDate: true,
			timezone: true,
			cancelledAt: true,
      placeholderImageNumber: true,
			draft: true,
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
		orderBy: {
			startDate: currentTab === TabsSchema.Values.past ? 'desc' : 'asc',
		},
	})
	const cancelledEventCount = prisma.event
		.count({
			where: {
				clientId: client.id,
				cancelledAt: {not: null},
			},
		})
		.then(res => res)
	const currentEventCount = prisma.event
		.count({
			where: {
				clientId: client.id,
				endDate: {gt: new Date()},
			},
		})
		.then(res => res)
	const pastEventCount = prisma.event
		.count({
			where: {
				clientId: client.id,
				endDate: {lte: new Date()},
			},
		})
		.then(res => res)
	const draftEventCount = prisma.event
		.count({
			where: {
				clientId: client.id,
				draft: true,
			},
		})
		.then(res => res)

	return {
		events,
		locale,
		tab: currentTab,
		currentEventCount,
		pastEventCount,
		draftEventCount,
		cancelledEventCount,
	}
}

export default function Events({loaderData}: Route.ComponentProps) {
	const {
		events,
		locale,
		tab,
		currentEventCount,
		pastEventCount,
		draftEventCount,
		cancelledEventCount,
	} = loaderData
	const [currentTab] = useQueryState('tab', {
		defaultValue: tab,
	})
	const tabs = TabsSchema.options.map(tab => ({
		name: tab,
		count:
			tab === TabsSchema.Values.current ? (
				<CountAsync promise={currentEventCount} />
			) : tab === TabsSchema.Values.past ? (
				<CountAsync promise={pastEventCount} />
			) : tab === TabsSchema.Values.cancelled ? (
				<CountAsync promise={cancelledEventCount} />
			) : (
				<CountAsync promise={draftEventCount} />
			),
	}))

	return (
		<div className="flex flex-col grow">
			<h1>Events</h1>
			<nav className="flex gap-x-8 w-full items-center relative mb-3 overflow-x-auto">
				{tabs.map(tab => (
					<Link
						key={tab.name}
						to={`?tab=${tab.name}`}
						className={cn(
							'group inline-flex items-center border-b-2 py-4 px-1 text-sm font-medium shrink-0 z-10 gap-3',
							tab.name === currentTab
								? 'border-primary text-primary'
								: 'border-transparent text-muted-foreground hover:text-primary',
						)}
					>
						{tab.name}
						{tab.count}
					</Link>
				))}
			</nav>

			{isEmpty(events) ? (
				<div className="flex items-center justify-center">
					<EmptyState
						title="No events"
						description="Create an event to get started"
						action={{
							to: '/events/new',
							label: 'Create event',
							type: 'link',
						}}
						icons={[EnvelopePlusIcon, BroadcastIcon, RocketIcon]}
					/>
				</div>
			) : (
				<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-fr gap-3 sm:gap-6">
					<Link
						to="/events/new"
						className="text-left rounded-xl hover:shadow group transition-all transform-gpu"
					>
						<Card className="h-full">
							<div className="w-full h-full rounded-xl flex flex-col items-center justify-center transition-all transform-gpu">
								<EnvelopePlusIcon className="size-1/4 fill-secondary-500 group-hover:fill-primary transition-all transform-gpu" />
								<span
									className={cn(
										buttonVariants({variant: 'link'}),
										'text-xl font-semibold !p-0 text-muted-foreground group-hover:text-primary transition-all transform-gpu',
									)}
								>
									Create event
								</span>
							</div>
						</Card>
					</Link>
					{events.map(event => (
						<EventCard key={event.id} event={event} locale={locale} />
					))}
				</div>
			)}
		</div>
	)
}
