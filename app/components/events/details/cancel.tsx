import {Cancel01Icon} from '@hugeicons/react'
import {useState} from 'react'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {Button} from '~/components/ui/button'
import {type EventProps} from './details'

interface EventCancelProps {
	event: EventProps
}

export default function EventCancel({event}: EventCancelProps) {
	const [open, setOpen] = useState(false)
	return (
		<>
			<Button
				type="button"
				variant="ghost"
				className="text-destructive hover:text-destructive group focus:outline-none text-xs shrink-0"
				onClick={() => setOpen(true)}
			>
				<span className="sr-only">Cancel event</span>
				<Cancel01Icon className="size-6" />
			</Button>
			<ConfirmDeleteDialog
				id={event.id}
				open={open}
				setOpen={setOpen}
				resource="event"
				title="Cancel this event?"
				description="Are you sure you want to cancel this event? This action is irreversible and will notify all guests of the cancellation."
				action="Cancel event"
				cancelText="Keep event"
			/>
		</>
	)
}
