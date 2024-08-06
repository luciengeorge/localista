import {invariantResponse} from '@epic-web/invariant'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {
	Link,
	Outlet,
	useLoaderData,
	useLocation,
	useNavigate,
} from '@remix-run/react'
import clsx from 'clsx'
import {useState} from 'react'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {EditIcon} from '~/components/icons/edit_icon'
import {SquareArrowUpRightIcon} from '~/components/icons/square_arrow_up_right_icon'
import {TrashIcon} from '~/components/icons/trash_icon'
import {Button, buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	const acceptLanguage = request.headers.get('accept-language')
	const locale = acceptLanguage ? acceptLanguage.split(',')[0] : 'en-US'

	const event = await prisma.event.findUnique({
		where: {id: id, clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
		},
		include: {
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
						select: {url: true},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return json({event, locale})
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	await prisma.event
		.delete({
			where: {id, clientId: client.id},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to delete the event',
			})
		})

	return await redirectWithToast('/events', {
		status: 'success',
		description: 'The event has been successfully deleted',
	})
}

export default function EventAddress() {
	const {event} = useLoaderData<typeof loader>()
	const location = useLocation()
	const navigate = useNavigate()
	const pathname = location.pathname
	const [open, setOpen] = useState(false)

	const tabs = [
		{name: 'Event Details', to: `/events/${event.id}`, current: true},
		{
			name: 'Target Audience',
			to: `/events/${event.id}/target`,
			current: false,
		},
		{name: 'Event Goals', to: `/events/${event.id}/goals`, current: false},
	].map(tab => ({
		...tab,
		current: pathname.match(new RegExp(`^${tab.to}$`)),
	}))

	return (
		<div>
			<div className="sm:hidden">
				<label htmlFor="tabs" className="sr-only">
					Select a tab
				</label>
				<select
					id="tabs"
					name="tabs"
					className="block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm"
					defaultValue={tabs.find(tab => tab.current)?.name}
					onChange={e => {
						const selectedTab = tabs.find(tab => tab.name === e.target.value)
						if (selectedTab) {
							navigate(selectedTab.to)
						}
					}}
				>
					{tabs.map(tab => (
						<option key={tab.name}>{tab.name}</option>
					))}
				</select>
			</div>
			<div className="hidden sm:block">
				<div className="border-b border-gray-200 flex items-center justify-between">
					<nav className="-mb-px flex space-x-8" aria-label="Tabs">
						{tabs.map(tab => (
							<Link
								key={tab.name}
								to={tab.to}
								className={clsx(
									tab.current
										? 'border-primary-500 text-primary-600'
										: 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
									'whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium',
								)}
								aria-current={tab.current ? 'page' : undefined}
							>
								{tab.name}
							</Link>
						))}
					</nav>
					<div className="flex items-center gap-3">
						<Link
							to="./edit"
							className={cn(
								buttonVariants({variant: 'primary'}),
								'flex items-center gap-2',
							)}
						>
							Edit <EditIcon className="size-4" />
						</Link>
						<Button
							type="button"
							variant="destructive"
							className="gap-2"
							onClick={() => setOpen(true)}
						>
							Delete
							<TrashIcon className="size-5" />
						</Button>
						<ConfirmDeleteDialog
							id={event.id}
							open={open}
							setOpen={setOpen}
							resource="event"
						/>
						<Link
							to={`/events/p/${event.id}`}
							className={cn(
								buttonVariants({variant: 'link'}),
								'flex items-center gap-2',
							)}
							target="_blank"
						>
							preview <SquareArrowUpRightIcon className="size-4" />
						</Link>
					</div>
				</div>
			</div>
			<div className="my-10">
				<Outlet />
			</div>
		</div>
	)
}
