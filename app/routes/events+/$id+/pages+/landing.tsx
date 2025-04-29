import {invariantResponse} from '@epic-web/invariant'
import {BrushIcon, EyeIcon} from '@hugeicons/react'
import {useEffect, useState} from 'react'
import {Link} from 'react-router'
import {EventDetails} from '~/components/events/details/details.tsx'
import EventLogoForm from '~/components/events/details/event-logo-form.tsx'
import {eventLogoSizePx} from '~/components/events/logo.tsx'
import {ShareEventBanner} from '~/components/events/share-event-banner.tsx'
import ArticleContainer from '~/components/ui/article-container.tsx'
import {Button, buttonVariants} from '~/components/ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth/auth.server.ts'
import {prisma} from '~/utils/data/db.server.ts'
import {shiftHexColor} from '~/utils/misc/colors.ts'
import EventConfigForm from '../../p.$id+/__event_config_form.tsx'
import {type PreviewEventConfig} from '../../p.$id+/index.tsx'
import {Route} from './+types/landing.ts'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Landing Page',
	actions: (data: LoaderReturnType) => [
		{
			to: `/events/${data.event.id}/edit`,
			label: 'edit event',
			variant: 'default',
		},
	],
}

export async function loader({
	request,
	params,
}: {
	request: Request
	params: {id: string}
}) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId},
		select: {
			id: true,
			title: true,
			startDate: true,
			capacity: true,
			endDate: true,
			timezone: true,
			description: true,
			externalLandingPageUrl: true,
			externalRsvpUrl: true,
			draft: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
			type: true,
			logo: {select: {id: true, variants: {select: {url: true}}}},
			user: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
			form: {
				select: {id: true},
			},
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			client: {
				select: {
					id: true,
					name: true,
					slug: true,
				},
			},
			_count: {
				select: {
					guests: {
						where: {
							OR: [
								{
									event: {waitlistEnabledAt: {not: null}},
									reviewStatus: 'APPROVED',
								},
								{event: {waitlistEnabledAt: null}},
							],
						},
					},
				},
			},
			eventConfig: {
				select: {
					titleColor: true,
					titleFont: true,
					titleFontSize: true,
					accentColor: true,
					accentFont: true,
					accentFontSize: true,
					textColor: true,
					textFont: true,
					textFontSize: true,
					btnColor: true,
					bgColor: true,
					showAttendance: true,
					showLocation: true,
				},
			},
		},
	})

	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0]?.url

	invariantResponse(event, 'Event not found', {status: 404})

	const recommendedFontNames = [
		'Poppins',
		'DM Sans',
		'Roboto',
		'Raleway',
		'Urbanist',
	]

	const recommendedFonts = await prisma.fontInfo.findMany({
		where: {family: {in: recommendedFontNames}},
	})

	const googleMapsAPIKey = process.env.GOOGLE_MAPS_API_KEY

	return {
		event,
		client: event.client,
		recommendedFonts,
		eventLogoAdded,
		eventLogoUrl,
		googleMapsAPIKey,
	}
}

export default function LandingPage({loaderData}: Route.ComponentProps) {
	const {
		event,
		client,
		recommendedFonts,
		eventLogoAdded,
		eventLogoUrl,
		googleMapsAPIKey,
	} = loaderData
	const [eventConfig, setEventConfig] = useState(event.eventConfig)
	const [previewEventConfig, setPreviewEventConfig] =
		useState<PreviewEventConfig | null>(null)

	useEffect(() => {
		if (previewEventConfig) {
			setEventConfig(previewEventConfig)
		}
	}, [previewEventConfig])

	const [configFormOpen, setConfigFormOpen] = useState(false)

	return (
		<div className="flex flex-col">
			<div className="mb-2">
				<h1 className="font-unbounded">Your Event Page</h1>
				<h2 className="text-base font-heading uppercase">
					Allow your guests to learn about your event
				</h2>
			</div>
			<ShareEventBanner
				title="Share this event page"
				event={event}
				client={client}
				className="mb-2"
			/>
			<div
				className="relative w-full rounded-xl p-4 sm:p-10 border"
				style={{
					backgroundColor: eventConfig?.bgColor ? eventConfig.bgColor : '',
					borderColor: eventConfig?.bgColor
						? shiftHexColor(eventConfig.bgColor, 50)
						: '',
				}}
				suppressHydrationWarning
			>
				<EventLogoForm
					eventId={event.id}
					eventLogoAdded={eventLogoAdded}
					eventLogoUrl={eventLogoUrl}
					className="absolute !top-3 left-3"
					size={eventLogoSizePx}
				/>
				<div className="flex items-center justify-end gap-x-3 w-fit absolute top-3 right-3">
					<Tooltip>
						<TooltipTrigger asChild>
							<div className="relative group">
								<div className="absolute transition-all duration-750 opacity-20 -inset-px bg-gradient-to-r from-[#44BCFF] via-[#FF44EC] to-[#FF675E] rounded-xl blur-md group-hover:opacity-100 group-hover:-inset-1 group-hover:duration-200 animate-tilt"></div>
								<Button
									type="button"
									variant="default"
									size="icon"
									onClick={() => setConfigFormOpen(true)}
									className="relative z-10"
								>
									<span className="sr-only">Customise pages theme</span>
									<BrushIcon className="size-4" />
								</Button>
							</div>
						</TooltipTrigger>
						<TooltipContent>Customise pages theme</TooltipContent>
					</Tooltip>
					<Link
						to={`/events/p/${event.id}`}
						className={buttonVariants({variant: 'default'})}
						target="_blank"
						rel="noreferrer"
					>
						<span className="max-sm:sr-only">Preview event page</span>
						<EyeIcon className="size-4" />
					</Link>
				</div>
				<ArticleContainer className="max-sm:pt-20">
					<EventDetails
						event={event}
						eventConfig={eventConfig}
						mode="preview"
						eventLogoAdded={eventLogoAdded}
						eventLogoUrl={eventLogoUrl}
						googleMapsAPIKey={googleMapsAPIKey}
					/>
				</ArticleContainer>
			</div>

			<EventConfigForm
				event={event}
				recommendedFonts={recommendedFonts}
				open={configFormOpen}
				setOpen={setConfigFormOpen}
				setPreviewEventConfig={setPreviewEventConfig}
			/>
		</div>
	)
}
