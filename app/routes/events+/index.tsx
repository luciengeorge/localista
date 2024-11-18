import {CalendarAdd01Icon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {z} from 'zod'
import homebgAssetUrl from '~/assets/images/home_bg.svg?url'
import {EventCard} from '~/components/event_card'
import {EventCount} from '~/components/event_count'
import {H1} from '~/components/h1'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'
import {Logo} from '~/components/icons/logo'
import {buttonVariants} from '~/components/ui/button'
import {Card} from '~/components/ui/card'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {cn, getLocaleFromRequest, isEmpty} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENTS_PATH_REGEX = /^\/events\/?$/

const TabsSchema = z.enum(['current', 'past', 'draft'])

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
	const [, setCurrentTab] = useQueryState('tab', {
		defaultValue: tab,
	})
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
				className="mb-6 flex flex-col grow"
			>
				<TabsList className="bg-transparent justify-start gap-10 mb-6">
					{tabs.map(tab => (
						<TabsTrigger
							key={tab.name}
							value={tab.name}
							className="border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-semibold rounded-none outline-none gap-3"
						>
							<span>{capitalCase(tab.name)}</span> {tab.count}
						</TabsTrigger>
					))}
				</TabsList>
				<TabsContent
					value={tab}
					className="outline-none grow flex flex-col"
					tabIndex={-1}
				>
					{isEmpty(events) ? (
						tab === TabsSchema.Values.current ? (
							<>
								<div className="absolute inset-0 -z-10">
									<img
										src={homebgAssetUrl}
										alt=""
										className="size-full object-cover object-center"
									/>
								</div>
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
										<CalendarAdd01Icon className="mx-auto size-6" />
										Create event
									</Link>
								</div>
							</>
						) : (
							<h4 className="text-gray-400 italic font-normal">
								No {tab} events found
							</h4>
						)
					) : (
						<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-fr gap-3 sm:gap-6">
							{events.map(event => (
								<EventCard key={event.id} event={event} locale={locale} />
							))}
							<Link
								to="/events/new"
								className="text-left rounded-xl hover:scale-105 hover:shadow-xl group transition-all transform-gpu"
							>
								<Card className="h-full">
									<div className="w-full h-full bg-gradient-to-br from-secondary-100 to-secondary-50 rounded-xl flex flex-col items-center justify-center transition-all transform-gpu">
										<EnvelopePlusIcon className="size-1/4 fill-secondary-500 group-hover:fill-primary transition-all transform-gpu" />
										<span
											className={cn(
												buttonVariants({variant: 'link'}),
												'text-xl font-semibold !p-0 text-secondary-500 group-hover:text-primary transition-all transform-gpu',
											)}
										>
											Create event
										</span>
									</div>
								</Card>
							</Link>
						</div>
					)}
				</TabsContent>
			</Tabs>
		</div>
	)
}
