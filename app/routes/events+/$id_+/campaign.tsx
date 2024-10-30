import {invariantResponse} from '@epic-web/invariant'
import {
	ArrowLeft01Icon,
	InformationCircleIcon,
	Mail01Icon,
} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, Outlet, useLoaderData, useMatches} from '@remix-run/react'
import {Fragment} from 'react/jsx-runtime'
import {z} from 'zod'
import {H1} from '~/components/h1'
import {InstagramIcon} from '~/components/icons/instagram_icon'
import {LinkedinIcon} from '~/components/icons/linkedin_icon'
import {SmsIcon} from '~/components/icons/sms_icon'
import {TelegramIcon} from '~/components/icons/telegram_icon'
import {TwitterIcon} from '~/components/icons/twitter_icon'
import {WhatsappIcon} from '~/components/icons/whatsapp_icon'
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '~/components/ui/breadcrumb'
import {buttonVariants} from '~/components/ui/button'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {cn} from '~/utils/misc'

const BreadcrumFunction = z.object({
	handle: z.object({
		breadcrumb: z.function().args(z.object({slug: z.string()})),
	}),
	data: z.object({slug: z.string()}),
})
const BreadcrumbHandleMatch = BreadcrumFunction.or(
	z.object({
		handle: z.object({breadcrumb: z.any()}),
	}),
)

export const handle = {
	breadcrumb: <span>All channels</span>,
}

export const channels = [
	{
		handle: 'email',
		name: 'Email',
		Icon: Mail01Icon,
	},
	{
		handle: 'instagram',
		name: 'Instagram DM',
		Icon: InstagramIcon,
	},
	{
		handle: 'whatsapp',
		name: 'WhatsApp',
		Icon: WhatsappIcon,
	},
	{
		handle: 'linkedin',
		name: 'LinkedIn',
		Icon: LinkedinIcon,
	},
	{
		handle: 'telegram',
		name: 'Telegram',
		Icon: TelegramIcon,
	},
	{
		handle: 'twitter',
		name: 'Twitter',
		Icon: TwitterIcon,
	},
	{
		handle: 'sms',
		name: 'SMS',
		Icon: SmsIcon,
	},
]

export const meta: MetaFunction<typeof loader> = ({data}) => {
	return [
		{
			title: `${data?.event ? 'Templates for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? 'Templates for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/templates`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.id
	const slug = params.slug
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			title: true,
			templates: {select: {id: true}},
			guests: {select: {id: true}},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	if (event.guests.length === 0) {
		throw await redirectWithToast(`/events/${event.id}/guests`, {
			status: 'info',
			title: 'No guests found',
			description: 'Add guests to your event before creating a campaign',
		})
	}

	return {event, slug}
}

export default function Campaign() {
	const {event, slug} = useLoaderData<typeof loader>()
	const matches = useMatches()
	const breadcrumbs = matches
		.map(m => {
			const result = BreadcrumbHandleMatch.safeParse(m)
			if (!result.success || !result.data.handle.breadcrumb) return null

			const breadcrumbFunction = BreadcrumFunction.safeParse(result.data)
			const breadcrumb = breadcrumbFunction.success
				? breadcrumbFunction.data.handle.breadcrumb({
						slug: breadcrumbFunction.data.data.slug,
					})
				: result.data.handle.breadcrumb
			return {
				id: m.id,
				to: m.pathname,
				children: breadcrumb,
			}
		})
		.filter(Boolean) as {id: string; to: string; children: React.ReactNode}[]

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between">
				<h3 className="text-lg sm:text-xl">
					<Link
						to={`/events/${event.id}`}
						className="flex items-center gap-1 font-semibold text-lg"
					>
						{event.title}
					</Link>
				</h3>
				{event.templates.length > 0 ? (
					<Link
						to={`/events/${event.id}/campaign/summary`}
						className={buttonVariants({variant: 'default'})}
					>
						Go to summary
					</Link>
				) : (
					<TooltipProvider>
						<Tooltip>
							<TooltipTrigger
								className={cn(
									buttonVariants({variant: 'default'}),
									'opacity-50 cursor-default gap-2',
								)}
							>
								Go to summary <InformationCircleIcon className="size-4" />
							</TooltipTrigger>
							<TooltipContent>
								Create a template before going to summary
							</TooltipContent>
						</Tooltip>
					</TooltipProvider>
				)}
			</div>
			<div className="flex items-center justify-between gap-3">
				<Link
					to={`/events/${event.id}/guests`}
					className="flex items-center gap-1"
				>
					<ArrowLeft01Icon className="size-4" /> Back to guests
				</Link>
			</div>
			<H1 className="mb-3">Build your campaign</H1>
			{slug ? null : (
				<h2 className="text-lg font-semibold !mt-2">
					Choose the channel for which you want to build out a template.
				</h2>
			)}
			{breadcrumbs.length === 1 ? null : (
				<div className="mb-3">
					<Breadcrumb>
						<BreadcrumbList>
							{breadcrumbs.map(({id, to, children}, index) => (
								<Fragment key={id}>
									{index > 0 ? <BreadcrumbSeparator /> : null}
									<BreadcrumbItem>
										{index === breadcrumbs.length - 1 ? (
											<BreadcrumbPage>{children}</BreadcrumbPage>
										) : (
											<BreadcrumbLink asChild>
												<Link to={to} prefetch="intent">
													{children}
												</Link>
											</BreadcrumbLink>
										)}
									</BreadcrumbItem>
								</Fragment>
							))}
						</BreadcrumbList>
					</Breadcrumb>
				</div>
			)}
			<Outlet />
		</div>
	)
}
