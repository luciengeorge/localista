import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {z} from 'zod'
import {CountAsync} from '~/components/count_async'
import {EventCard} from '~/components/event_card'
import {H1} from '~/components/h1'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'
import {Logo} from '~/components/icons/logo'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, getLocaleFromRequest, isEmpty} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENTS_INDEX_PATH_REGEX = /^\/events\/?$/

const TabsSchema = z.enum(['current', 'past', 'draft', 'cancelled'])

export const meta: MetaFunction<typeof loader> = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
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

export async function loader({request}: LoaderFunctionArgs) {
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
			where: {clientId: client.id, cancelledAt: {not: null}},
		})
		.then(res => res)
	const currentEventCount = prisma.event
		.count({
			where: {clientId: client.id, endDate: {gt: new Date()}},
		})
		.then(res => res)
	const pastEventCount = prisma.event
		.count({
			where: {clientId: client.id, endDate: {lte: new Date()}},
		})
		.then(res => res)
	const draftEventCount = prisma.event
		.count({
			where: {clientId: client.id, draft: true},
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

export default function Events() {
	const {
		events,
		locale,
		tab,
		currentEventCount,
		pastEventCount,
		draftEventCount,
		cancelledEventCount,
	} = useLoaderData<typeof loader>()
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
			<H1>Events</H1>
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
				tab === TabsSchema.Values.current ? (
					<div className="grow flex flex-col items-center gap-10 h-full">
						<Card>
							<CardHeader className="items-center justify-center">
								<Logo className="size-28 [&>path.fill-secondary-300]:fill-primary" />

								<h1 className="text-3xl md:text-6xl text-center">
									Welcome to Localista
								</h1>
							</CardHeader>
							<CardContent className="flex flex-col items-center justify-center">
								<p className="text-xl md:text-2xl max-w-lg text-center">
									Communicate with your guests authentically at scale.
								</p>
							</CardContent>
							<CardFooter className="flex items-center justify-center">
								<Link
									to="./new"
									className={cn(
										buttonVariants({variant: 'primary', size: 'xl'}),
										'gap-3',
									)}
								>
									<EnvelopePlusIcon className="fill-white mx-auto size-6" />
									Create event
								</Link>
							</CardFooter>
						</Card>
					</div>
				) : (
					<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-fr gap-3 sm:gap-6">
						<Link
							to="/events/new"
							className="text-left rounded-xl hover:shadow group transition-all transform-gpu h-full"
						>
							<Card className="h-full">
								<AspectRatio
									ratio={17 / 25}
									className="flex flex-col items-center justify-center"
								>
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
								</AspectRatio>
							</Card>
						</Link>
					</div>
				)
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
