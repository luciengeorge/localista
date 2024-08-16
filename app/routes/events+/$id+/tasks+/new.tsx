import {invariantResponse} from '@epic-web/invariant'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {DashboardSquareAddIcon} from '~/components/icons/dashboard_square_add_icon'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {action, TaskForm} from '~/routes/tasks+/__task_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)

	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {id: true},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {
		event,
	}
})

export default function NewTask() {
	const {event} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = (value: boolean) => {
		setOpen(value)
		if (!value) {
			setTimeout(() => navigate(`/events/${event.id}`), 200)
		}
	}

	useEffect(() => {
		setOpen(true)
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader className="flex-row items-center gap-3">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
						<DashboardSquareAddIcon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<DialogTitle>Create a new task</DialogTitle>
				</DialogHeader>
				<TaskForm eventId={event.id} />
			</DialogContent>
		</Dialog>
	)
}
