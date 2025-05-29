import XCrossIcon from "@/components/icons/xcross-icon";
import {ConfirmDeleteDialog} from '@/components/confirm_delete_dialog'
import {Button} from '@/components/ui/button'
import {useState} from 'react'

interface EventCancelProps {
	open?: boolean
	setOpen?: (open: boolean) => void
	eventId: string
}

export default function EventCancel({
	eventId,
	open: externalOpen,
	setOpen: externalSetOpen,
}: EventCancelProps) {
	const [internalOpen, internalSetOpen] = useState(false)
	const useExternalControl =
		externalOpen !== undefined && externalSetOpen !== undefined
	const open = useExternalControl ? externalOpen : internalOpen
	const setOpen = useExternalControl ? externalSetOpen : internalSetOpen

	return (
		<>
			{!useExternalControl ? (
				<Button
					type="button"
					variant="ghost"
					className="text-destructive hover:text-destructive group focus:outline-none text-xs shrink-0"
					onClick={() => setOpen(true)}
				>
					<span className="sr-only">Cancel event</span>
					<XCrossIcon className="size-6" />
				</Button>
			) : null}
			<ConfirmDeleteDialog
				id={eventId}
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
