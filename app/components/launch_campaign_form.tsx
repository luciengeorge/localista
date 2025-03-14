import {SentIcon, UnavailableIcon} from '@hugeicons/react'
import {useSpinDelay} from 'spin-delay'
import {useIsPending} from '~/hooks/use-is-pending'
import {type LoaderReturnType} from '~/routes/events+/$id+/communication+/summary'
import {Form} from './forms'
import {Spinner} from './spinner'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'

interface LaunchCampaignFormProps {
	event: LoaderReturnType['event']
	emailAccount: LoaderReturnType['emailAccount']
}

export function LaunchCampaignForm({
	event,
	emailAccount,
}: LaunchCampaignFormProps) {
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return event.campaignSentAt ? (
		<Button variant="primary" disabled>
			Campaign launched
		</Button>
	) : (
		<Dialog>
			<DialogTrigger className={buttonVariants()}>
				Launch Campaign
			</DialogTrigger>
			<DialogContent>
				<div className="sm:flex sm:items-start">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<SentIcon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left space-y-3">
						<DialogHeader>
							<DialogTitle>Launch Campaign</DialogTitle>
						</DialogHeader>
						<DialogDescription>
							Are you sure you want to launch the campaign? Launching the
							campaign will send the emails to your guests. This action cannot
							be undone.
						</DialogDescription>
					</div>
				</div>
				<DialogFooter>
					<DialogTrigger className={buttonVariants({variant: 'default'})}>
						Cancel
					</DialogTrigger>
					<Form method="POST" className="flex flex-col items-end justify-end">
						<Button
							variant="primary"
							disabled={!emailAccount?.email || isPending}
						>
							Launch Campaign
							{emailAccount?.email ? (
								<>
									<SentIcon className="size-4" />
									<Spinner active={isLoading} />
								</>
							) : (
								<UnavailableIcon className="size-4" />
							)}
						</Button>
					</Form>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
