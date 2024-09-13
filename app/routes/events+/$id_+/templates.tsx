import {invariantResponse} from '@epic-web/invariant'
import {ChevronLeftIcon} from '@heroicons/react/24/outline'
import {ChevronRightIcon} from '@radix-ui/react-icons'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {Link, Outlet, useLoaderData, useMatches} from '@remix-run/react'
import {Fragment} from 'react/jsx-runtime'
import {z} from 'zod'
import {H1} from '~/components/h1'
import {EmailIcon} from '~/components/icons/email_icon'
import {InstgramIcon} from '~/components/icons/instagram_icon'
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
import {requireUser} from '~/utils/auth.server'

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
		handle: 'instagram',
		name: 'Instagram DM',
		Icon: InstgramIcon,
	},
	{
		handle: 'email',
		name: 'Email',
		Icon: EmailIcon,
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

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	return {eventId}
})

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
			<Link to={`/events/${eventId}`} className="flex items-center gap-1 mb-10">
				<ChevronLeftIcon className="size-4" />
				<span>back</span>
			</Link>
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
