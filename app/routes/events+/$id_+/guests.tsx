import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, json} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {UserRemoveIcon} from '~/components/icons/user_remove_icon'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const id = params.id
	invariantResponse(id, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			guests: {
				select: {
					id: true,
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})
	const redirectTo = new URLSearchParams({redirectTo: `/events/${id}/guests`})
	const importContactLink = ['/contacts/import', redirectTo].join('?')
	const newContactLink = ['/contacts/new', redirectTo].join('?')

	return json({event, importContactLink, newContactLink})
}

export default function Guests() {
	const {event, importContactLink, newContactLink} =
		useLoaderData<typeof loader>()
	const guests = event.guests

	return (
		<div className="flex flex-col h-full">
			<h1>{guests.length > 0 ? 'Your Guests' : 'Pick your guest list'}</h1>
			<div className="flex flex-col items-center justify-center gap-3 h-full">
				<UserRemoveIcon className="size-24" />
				<h3>You have no contacts</h3>
				<span className="text-center">
					But you're in the right place! Start by building your CRM
				</span>
				<Link
					to={importContactLink}
					className={buttonVariants({variant: 'primary', size: 'xl'})}
				>
					Let's do it!
				</Link>
				<div className="flex flex-col gap-1">
					<span className="text-center">
						Or add a single contact{' '}
						<Link
							to={newContactLink}
							className="text-primary hover:text-primary-700"
						>
							here
						</Link>
					</span>
				</div>
			</div>
		</div>
	)
}
