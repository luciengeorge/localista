import {CalendarAdd01Icon} from '@hugeicons/react'
import {
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useEffect, useRef} from 'react'
import {z} from 'zod'
import eventsStylesheetUrl from '~/assets/stylesheets/events/index.css?url'
import {EventCard} from '~/components/event_card'
import {EventCount} from '~/components/event_count'
import {H1} from '~/components/h1'
import {Logo} from '~/components/icons/logo'
import {buttonVariants} from '~/components/ui/button'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, getLocaleFromRequest, isEmpty} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENTS_PATH_REGEX = /^\/events\/?$/

const TabsSchema = z.enum(['current', 'past', 'draft'])

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventsStylesheetUrl}]
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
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
			content: 'https://app.localista.ai/events',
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
			...(currentTab === TabsSchema.Values.past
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
	} = useLoaderData<typeof loader>()
	const [currentTab, setCurrentTab] = useQueryState('tab', {
		defaultValue: tab,
	})
	const containerRef = useRef<HTMLDivElement>(null)
	const activeTabRef = useRef<HTMLButtonElement>(null)
	const tabs = TabsSchema.options.map(tab => ({
		name: tab,
		count:
			tab === TabsSchema.Values.current ? (
				<EventCount promise={currentEventCount} />
			) : tab === TabsSchema.Values.past ? (
				<EventCount promise={pastEventCount} />
			) : (
				<EventCount promise={draftEventCount} />
			),
	}))

	useEffect(() => {
		const container = containerRef.current

		if (currentTab && container) {
			const activeTabElement = activeTabRef.current

			if (activeTabElement) {
				const {offsetLeft, offsetWidth} = activeTabElement

				const clipLeft = offsetLeft
				const clipRight = offsetLeft + offsetWidth
				container.style.clipPath = `inset(0 ${Number(100 - (clipRight / container.offsetWidth) * 100).toFixed()}% 0 ${Number((clipLeft / container.offsetWidth) * 100).toFixed()}% round 50px)`
			}
		}
	}, [containerRef, currentTab])

	return (
		<div className="flex flex-col grow gap-3">
			<div className="flex items-center justify-between mb-3">
				<div className="sm:flex-auto">
					<H1 className="mb-0">Events</H1>
				</div>

				<Link to="./new" className={buttonVariants({variant: 'primary'})}>
					Add event
				</Link>
			</div>
			<Tabs
				defaultValue={tab}
				onValueChange={(value: string) => setCurrentTab(value)}
				className="flex flex-col grow relative items-start w-full"
			>
				<div className="relative w-fit">
					<TabsList className="bg-transparent relative w-fit justify-start gap-2">
						{tabs.map(tab => (
							<TabsTrigger
								key={tab.name}
								value={tab.name}
								className="flex items-center !bg-transparent justify-around data-[state=active]:shadow-none !rounded-full outline-none gap-3 text-foreground px-6"
								ref={tab.name === currentTab ? activeTabRef : null}
							>
								<span>{capitalCase(tab.name)}</span>{' '}
								<span className="text-foreground rounded bg-secondary-100">
									{tab.count}
								</span>
							</TabsTrigger>
						))}
					</TabsList>
					<div
						className="clip-path-container"
						ref={containerRef}
						style={{
							clipPath:
								currentTab === TabsSchema.Values.current
									? 'inset(0px 64% 0px 1% round 50px)'
									: currentTab === TabsSchema.Values.past
										? 'inset(0px 33% 0px 38% round 50px)'
										: 'inset(0px 1% 0px 69% round 50px)',
						}}
					>
						<TabsList className="bg-primary relative w-full justify-start gap-2">
							{tabs.map(tab => (
								<TabsTrigger
									value={tab.name}
									key={tab.name}
									className="flex items-center !bg-transparent justify-around data-[state=active]:shadow-none !rounded-full outline-none gap-3 !text-white px-6"
								>
									<span>{capitalCase(tab.name)}</span>{' '}
									<span className="text-foreground rounded bg-white">
										{tab.count}
									</span>
								</TabsTrigger>
							))}
						</TabsList>
					</div>
				</div>
				<TabsContent
					value={tab}
					className="outline-none grow flex flex-col mt-6 w-full"
					tabIndex={-1}
				>
					{isEmpty(events) ? (
						<>
							<div className="grow flex flex-col items-center justify-center w-full gap-10 h-full">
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
									<CalendarAdd01Icon className="mx-auto size-6" />
									Create event
								</Link>
							</div>
						</>
					) : (
						<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 md:gap-10">
							{events.map(event => (
								<EventCard key={event.id} event={event} locale={locale} />
							))}
						</div>
					)}
				</TabsContent>
			</Tabs>
		</div>
	)
}
