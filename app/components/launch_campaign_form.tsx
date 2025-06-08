import {useIsPending} from '@/hooks/use-is-pending'
import {Alert01Icon, SentIcon, UnavailableIcon} from '@hugeicons/react'
import type {EmailAccount, Event} from '@prisma/client'
import {useSpinDelay} from 'spin-delay'
import {Form} from './forms'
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
	event: Pick<Event, 'id' | 'title' | 'campaignSentAt'>
	guestCount: number
	emailAccount: Pick<EmailAccount, 'email'> | null
	isEmailAccountValid: boolean
}

export function LaunchCampaignForm({
	event,
	emailAccount,
	guestCount,
	isEmailAccountValid,
}: LaunchCampaignFormProps) {
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return event.campaignSentAt ? (
		<Button variant="primary" disabled>
			Campaign launched
		</Button>
	) : (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					disabled={
						!emailAccount?.email || !isEmailAccountValid || guestCount === 0
					}
					variant="primary"
				>
					Launch Campaign
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader className="flex flex-row items-center gap-x-4">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<SentIcon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<DialogTitle>Launch Campaign</DialogTitle>
				</DialogHeader>
				<DialogDescription>
					Are you sure you want to launch the campaign?
				</DialogDescription>
				<div className="flex flex-col rounded-lg bg-primary/10 p-2 text-primary">
					<p className="mb-2 flex items-center gap-x-2 font-medium">
						<Alert01Icon className="size-4" />
						Please ensure that you:
					</p>
					<ol className="flex list-inside list-decimal flex-col gap-2 text-sm text-muted-foreground">
						<li>
							Have included all necessary blocks (invitation, follow-up,
							reminder, and/or additional follow-ups). While you can edit
							templates later, new blocks cannot be added after launch.
						</li>
						<li>
							Understand that guests added after the campaign launch will only
							receive communications scheduled from that point forward.
						</li>
						<li>
							Understand that launching the campaign will send the emails to
							your guests. This action cannot be undone.
						</li>
					</ol>
				</div>

				<DialogFooter>
					<DialogTrigger className={buttonVariants({variant: 'default'})}>
						Cancel
					</DialogTrigger>
					<Form
						method="POST"
						action={`/events/${event.id}/communication/summary`}
						className="flex flex-col items-end justify-end"
					>
						<Button
							variant="primary"
							disabled={!emailAccount?.email || isPending}
							loading={isLoading}
						>
							Launch Campaign
							{emailAccount?.email ? (
								<SentIcon className="size-4" variant="solid" />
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
