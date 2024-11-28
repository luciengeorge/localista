import {useLoaderData, useNavigate} from '@remix-run/react'

import {invariantResponse} from '@epic-web/invariant'
import {UserAdd01Icon} from '@hugeicons/react'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useCallback, useEffect, useState} from 'react'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {ContactForm, action} from '~/routes/_contacts+/__contact_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {id: true},
	})
	invariantResponse(event, 'event not found', {status: 404})
	const referrer = `/events/${event.id}/guests`
	const customFields = await prisma.customField.findMany({
		where: {clientId: client.id},
		select: {
			id: true,
			label: true,
			name: true,
			datatype: true,
			defaultData: true,
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					data: true,
					contactId: true,
				},
			},
		},
	})

	return {event, referrer, customFields}
}

export default function GuestsNew() {
	const {referrer, customFields, event} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = useCallback(
		(value: boolean) => {
			setOpen(value)
			if (!value) {
				setTimeout(() => navigate(referrer), 200)
			}
		},
		[navigate, referrer],
	)

	useEffect(() => {
		setOpen(true)
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90%] overflow-scroll max-w-4xl" center>
				<div className="flex items-start w-full">
					<div className="mt-3 sm:mt-0 text-left w-full">
						<div className="sm:flex sm:items-center">
							<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
								<UserAdd01Icon
									className="size-6 text-primary-600"
									aria-hidden="true"
								/>
							</div>
							<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
								<DialogHeader>
									<DialogTitle>Add a Guest</DialogTitle>
								</DialogHeader>
							</div>
						</div>

						<div className="mt-2">
							<ContactForm
								referrer={referrer}
								clientCustomFields={customFields}
								eventId={event.id}
							/>
						</div>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	)
}
