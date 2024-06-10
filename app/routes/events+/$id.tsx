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
import {TrashIcon} from '~/components/icons/trash_icon'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	await requireUser(request)
	const client = await requireClient(request)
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
			// questions: {
			// 	select: {
			// 		id: true,
			// 		question: true,
			// 	},
			// },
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

	const address = await prisma.address.findUnique({
		where: {addressableId: event.id, addressableType: 'Event'},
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
	})

	return json({event: {...event, address}, locale})
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	await requireUser(request)
	const client = await requireClient(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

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
			<div className="flex items-center justify-between">
				<h2 className="heading">{event.title}</h2>
				<div className="flex items-center justify-end gap-3">
					<Link to={`/events/${event.id}/edit`}>
						<EditIcon className="size-5" />
						<span className="sr-only">Edit {event.title}</span>
					</Link>
					<button
						type="button"
						onClick={() => setOpen(true)}
						className="p-0 flex items-center justify-center text-destructive group focus:outline-none"
					>
						<TrashIcon className="size-5 group-hover:text-red-700" />
						<span className="sr-only">Delete</span>
					</button>
					<ConfirmDeleteDialog
						id={event.id}
						open={open}
						setOpen={setOpen}
						resource="event"
					/>
				</div>
			</div>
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
				<div className="border-b border-gray-200">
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
				</div>
			</div>
			<div className="my-10">
				<Outlet />
			</div>
		</div>
	)
}
