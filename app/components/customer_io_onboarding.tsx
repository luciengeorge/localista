import {CustomerIoIcon} from './icons/customer_io_icon'
import {buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'

export function CustomerIoOnboarding() {
	return (
		<Dialog>
			<DialogTrigger className={buttonVariants()}>connect</DialogTrigger>
			<DialogContent className="max-w-screen-xl">
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<CustomerIoIcon
							className="h-6 w-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Connect to Customer.io</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<video
					src="https://res.cloudinary.com/dkslekzyh/video/upload/v1731087587/Monosnap_screencast_2024-11-08_6_E2_80_AFpm-30-26_ylmgut.mov"
					className="w-full rounded-lg border border-secondary-200 shadow-lg"
					autoPlay
					muted
					controls
				/>
			</DialogContent>
		</Dialog>
	)
}
