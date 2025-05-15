import {type action as createStripeAccountAction} from '@/routes/api+/billing+/account'
import {ArrowLeftRightIcon, Link01Icon} from '@hugeicons/react'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {Logo} from '../icons/logo'
import {StripeIcon} from '../icons/stripe-icon'
import {Button} from '../ui/button'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogFooter,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
	ResponsiveDialogTrigger,
} from '../ui/responsive-dialog'

export function ConnectStripeAccountForm({
	paidTicketsEnabled,
	setPaidTicketsEnabled,
	clientHasStripeAccount,
}: {
	paidTicketsEnabled: boolean
	setPaidTicketsEnabled: React.Dispatch<React.SetStateAction<boolean>>
	clientHasStripeAccount: boolean
}) {
	const createStripeAccountDialogOpen =
		paidTicketsEnabled && !clientHasStripeAccount
	const createStripeAccountFetcher =
		useFetcher<typeof createStripeAccountAction>()
	const isStripeAccountCreatePending =
		createStripeAccountFetcher.state !== 'idle'
	const isStripeAccountLoading = useSpinDelay(isStripeAccountCreatePending)

	return (
		<ResponsiveDialog
			open={createStripeAccountDialogOpen}
			onOpenChange={setPaidTicketsEnabled}
		>
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<Link01Icon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>
								Connect your Stripe account
							</ResponsiveDialogTitle>
							<ResponsiveDialogDescription>
								Connect your Stripe account to start selling tickets.
							</ResponsiveDialogDescription>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<div className="flex items-center justify-center gap-4">
					<StripeIcon className="size-16 rounded-md" />
					<ArrowLeftRightIcon />
					<Logo className="size-16 rounded-md [&>path.fill-secondary-300]:fill-primary" />
				</div>

				<ResponsiveDialogFooter className="!flex-col">
					<div className="flex flex-col gap-2 sm:flex-row justify-end">
						<ResponsiveDialogTrigger asChild>
							<Button type="button" variant="default">
								Cancel
							</Button>
						</ResponsiveDialogTrigger>
						<createStripeAccountFetcher.Form
							method="POST"
							action="/api/billing/account"
						>
							<AuthenticityTokenInput />
							<HoneypotInputs />
							<Button
								disabled={isStripeAccountCreatePending}
								loading={isStripeAccountLoading}
							>
								Connect
							</Button>
						</createStripeAccountFetcher.Form>
					</div>
				</ResponsiveDialogFooter>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
