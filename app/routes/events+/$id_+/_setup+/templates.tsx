import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon, Mail01Icon} from '@hugeicons/react'
import {ChevronRightIcon} from '@radix-ui/react-icons'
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
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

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
	breadcrumb: (
		<div className="flex items-center gap-1">
			<span>Templates</span>
			<ChevronRightIcon />
			<span>All channels</span>
		</div>
	),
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

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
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
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {id: true, title: true},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {eventId, event}
}

export default function Templates() {
	const {eventId} = useLoaderData<typeof loader>()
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
		<>
			<div className="flex items-center justify-between">
				<Link
					to={`/events/${eventId}`}
					className="flex items-center gap-1 mb-6"
				>
					<ArrowLeft01Icon className="size-4" />
					<span>back to event</span>
				</Link>
				<div className="flex items-center justify-end gap-3">
					<Link
						to={`/events/${eventId}/guests`}
						className={buttonVariants({variant: 'outline'})}
					>
						Previous
					</Link>
					<Link
						to={`/events/${eventId}/campaign`}
						className={buttonVariants({variant: 'primary'})}
					>
						Next
					</Link>
				</div>
			</div>
			<H1 className="mb-3">Build your templates</H1>
			<h2 className="text-lg font-semibold mb-10">
				Choose the channel for which you want to build out a template.
			</h2>
			<Breadcrumb className="mb-10">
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
			<Outlet />
		</>
	)
}
