import {AlertDiamondIcon, CheckmarkBadge01Icon} from '@hugeicons/react'
import {useState} from 'react'
import {Button} from '../ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '../ui/dialog'

export function PaymentDialog({
	isPaymentSuccessful,
}: {
	isPaymentSuccessful: boolean
}) {
	const [open, setOpen] = useState(true)
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{isPaymentSuccessful ? 'Payment successful' : 'Payment failed'}
					</DialogTitle>
					<DialogDescription>
						{isPaymentSuccessful ? (
							<p>
								Thank you for your purchase! You're attendance has been
								confirmed.
							</p>
						) : (
							<p>
								There was an error processing your payment. Please try again.
							</p>
						)}
					</DialogDescription>
				</DialogHeader>
				<div className="flex items-center justify-center">
					{isPaymentSuccessful ? (
						<CheckmarkBadge01Icon
							className="size-16 text-success"
							variant="solid"
						/>
					) : (
						<AlertDiamondIcon className="size-16 text-warning" />
					)}
				</div>
				<DialogFooter>
					<DialogTrigger asChild>
						<Button variant="default" className="w-full">
							Dismiss
						</Button>
					</DialogTrigger>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
