import {CheckmarkBadge01Icon, Settings02Icon} from '@hugeicons/react'
import pluralize from 'pluralize'
import {Suspense, useMemo, useState} from 'react'
import {Await, useLoaderData} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {Badge} from '~/components/ui/badge'
import {useIsPending} from '~/hooks/use-is-pending'
import {
	icons,
	type LoaderReturnType,
	type loader as integrationsLoader,
} from '~/routes/settings+/integrations'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ConnectHubspotMeetingForm} from './connect-hubspot-meeting-form'
import {DialogMappingCrmFields} from './dialog-mapping-crm-fields'
import {MeetingLink} from './meeting-link'
import {
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	ProviderConnectionForm,
	ProviderNameSchema,
	SALESFORCE_PROVIDER_NAME,
	STRIPE_PROVIDER_NAME,
} from './provider-connection-form'
import {Button} from './ui/button'
import {Card, CardContent, CardFooter, CardHeader} from './ui/card'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
	ResponsiveSheetDescription,
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
	ResponsiveSheetTrigger,
} from './ui/responsive-sheet'
import {ScrollArea} from './ui/scroll-area'
import {Separator} from './ui/separator'
import {Skeleton} from './ui/skeleton'
export function Connection({
	connection,
	meetingLinks,
	fieldsMapped,
}: {
	connection: LoaderReturnType['connections'][number]
	meetingLinks: LoaderReturnType['meetingLinks']
	fieldsMapped: LoaderReturnType['mappedCrmFields']
}) {
	const {isEmailAccountValid} = useLoaderData<typeof integrationsLoader>()
	const providerName = ProviderNameSchema.parse(connection.providerName)
	const [open, setOpen] = useState(false)
	const [openDialogCrmMapping, setOpenDialogCrmMapping] =
		useState<boolean>(false)
	const Icon = icons[providerName]
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const isProviderOauth = useMemo(
		() =>
			connection.providerName === SALESFORCE_PROVIDER_NAME ||
			connection.providerName === HUBSPOT_PROVIDER_NAME,
		[connection.providerName],
	)
	const connectionHasFieldsMapped = useMemo(
		() =>
			fieldsMapped.some(
				field => field?.provider.toLowerCase() === connection.providerName,
			),
		[connection, fieldsMapped],
	)

	return (
		<Card>
			<div className="flex items-center justify-between">
				<CardHeader>
					<div className="flex items-center gap-3">
						<Icon className="size-12 rounded-md" />
						<div>
							<h3 className="text-lg font-semibold">
								{connection.providerName}
								{isProviderOauth ? (
									<Badge
										className="ml-2"
										variant={connectionHasFieldsMapped ? 'success' : 'default'}
									>
										{connectionHasFieldsMapped
											? 'Configured'
											: 'Not Configured'}
									</Badge>
								) : null}
							</h3>
							<p className="text-sm text-success flex items-center gap-1">
								Connected
								<CheckmarkBadge01Icon className="size-4 fill-success text-white" />
							</p>
						</div>
					</div>
				</CardHeader>
				<CardContent className="flex flex-wrap items-center justify-end h-full !pt-2 sm:!pt-3 md:!pt-4 lg:!pt-6">
					{isProviderOauth ? (
						<>
							<DialogMappingCrmFields
								providerName={
									(connection.providerName as typeof SALESFORCE_PROVIDER_NAME) ||
									typeof HUBSPOT_PROVIDER_NAME
								}
								open={openDialogCrmMapping}
								setOpen={setOpenDialogCrmMapping}
							/>
							<Button
								variant="default"
								onClick={() => setOpenDialogCrmMapping(true)}
							>
								<Settings02Icon size="14" />
								Configure
							</Button>
						</>
					) : null}
					{connection.providerName === STRIPE_PROVIDER_NAME ? null : (
						<>
							<ConfirmDeleteDialog
								id={connection.providerName}
								open={open}
								setOpen={setOpen}
								resource="connection"
								path={
									isProviderOauth
										? `/api/oauth/${connection.providerName}?id=${connection.id}`
										: `/auth/${connection.providerName}/delete`
								}
								action="disconnect"
								title={`Are you sure you want to disconnect your ${connection.providerName} account?`}
								description="This action is permanent and cannot be undone. you will lose all data associated with this account."
							/>
							<Button
								type="button"
								variant="link-destructive"
								disabled={isPending}
								onClick={() => setOpen(true)}
								loading={isLoading}
							>
								Disconnect
							</Button>
						</>
					)}

					{!isEmailAccountValid && providerName === EMAIL_PROVIDER_NAME ? (
						<ProviderConnectionForm
							providerName={providerName}
							type="Reconnect"
						/>
					) : null}
				</CardContent>
			</div>
			{connection.providerName === HUBSPOT_PROVIDER_NAME ? (
				<CardFooter className="!pt-0 flex-col gap-y-1 items-start">
					<ResponsiveSheet>
						<ResponsiveSheetTrigger>
							Add meeting calendars
						</ResponsiveSheetTrigger>
						<Suspense>
							<Await resolve={meetingLinks}>
								{meetingLinks => (
									<p className="text-xs text-muted-foreground">
										{meetingLinks.length === 0
											? 'No meeting calendars added'
											: `${pluralize('meeting calendar', meetingLinks.length, true)} added`}
									</p>
								)}
							</Await>
						</Suspense>
						<ResponsiveSheetContent>
							<ResponsiveSheetHeader>
								<ResponsiveSheetTitle>
									Add meeting calendars
								</ResponsiveSheetTitle>
							</ResponsiveSheetHeader>
							<ResponsiveSheetDescription>
								Choose your meeting calendar from the list below. You can add
								multiple meeting calendars to your account.
							</ResponsiveSheetDescription>
							<ConnectHubspotMeetingForm connectionId={connection.id} />
							<Suspense
								fallback={Array.from({length: 5}).map((_, index) => (
									<Skeleton key={index} className="w-full h-16 mb-4" />
								))}
							>
								<Await resolve={meetingLinks}>
									{meetingLinks => (
										<ScrollArea>
											<div className="flex flex-col gap-y-4">
												{meetingLinks.length > 0 ? (
													<Separator className="mt-4 md:mt-0" />
												) : null}
												{meetingLinks.map(meetingLink => (
													<MeetingLink
														key={meetingLink.id}
														meetingLink={meetingLink}
													/>
												))}
											</div>
										</ScrollArea>
									)}
								</Await>
							</Suspense>
						</ResponsiveSheetContent>
					</ResponsiveSheet>
				</CardFooter>
			) : null}
		</Card>
	)
}
