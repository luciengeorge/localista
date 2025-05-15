import {useBreakpoint} from '@/hooks/use-breakpoint'
import {useIsMobile} from '@/hooks/use-mobile'
import {
	CommTypeSchema,
	type TemplateContext,
} from '@/routes/events+/$id+/communication+/$slug'
import {TemplateTypeSchema} from '@/utils/events/campaigns/templates/schemas'
import {cn} from '@/utils/misc/misc'
import {Add01Icon, CheckmarkBadge01Icon, Menu01Icon} from '@hugeicons/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {Fragment, useMemo} from 'react'
import {Link} from 'react-router'
import {TemplateType} from '~/prisma/client'
import {FollowUpIcon} from './icons/follow-up-icon'
import {GuestApprovedIcon} from './icons/guest-approved-icon'
import {GuestPendingIcon} from './icons/guest-pending-icon'
import {GuestRejectedIcon} from './icons/guest-rejected-icon'
import {LocalistaEnvelope} from './icons/localista-envelope'
import {PostEventIcon} from './icons/post-event-icon'
import {ReminderIcon} from './icons/reminder-icon'
import {buttonVariants} from './ui/button'
import {Card, CardContent, CardHeader, CardTitle} from './ui/card'
import {ScrollArea} from './ui/scroll-area'
import {Sheet, SheetContent, SheetTrigger} from './ui/sheet'
import {useSidebar} from './ui/sidebar'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

export function TemplateNav({
	waitlistEnabled,
	templateTypes,
	context,
}: {
	waitlistEnabled: boolean
	templateTypes: TemplateType[]
	context: TemplateContext
}) {
	const isMobile = useIsMobile()
	const {open} = useSidebar()
	const breakpoint = useBreakpoint()
	const [commType] = useQueryState('commType', {
		defaultValue: waitlistEnabled
			? TemplateType.WAITLIST
			: TemplateType.INVITATION,
	})
	const categories = useMemo(
		() => [
			{
				category: 'Automated Emails',
				templates:
					waitlistEnabled && commType === CommTypeSchema.Values.automated
						? [
								{
									name: TemplateType.WAITLIST,
									icon: GuestPendingIcon,
									required: true,
									description: 'Sent to guests who sign up for the waitlist',
								},
								{
									name: TemplateType.APPROVED,
									icon: GuestApprovedIcon,
									required: true,
									description: 'Sent to guests who are approved',
								},
								{
									name: TemplateType.REJECTED,
									icon: GuestRejectedIcon,
									required: true,
									description: 'Sent to guests who are rejected',
								},
							]
						: commType === CommTypeSchema.Values.automated
							? [
									{
										name: TemplateType.CONFIRMATION,
										icon: LocalistaEnvelope,
										required: false,
										description: 'Sent to guests who register for the event',
									},
								]
							: [],
			},
			{
				category: 'Campaign Emails',
				templates:
					commType === CommTypeSchema.Values.campaign
						? [
								{
									name: TemplateType.INVITATION,
									icon: LocalistaEnvelope,
									required: false,
									description: 'Sent to all guests',
								},
								{
									name: TemplateType.FOLLOW_UP,
									icon: FollowUpIcon,
									required: false,
									description: "No response yet? Let's follow up!",
								},
								{
									name: TemplateType.REMINDER,
									icon: ReminderIcon,
									required: false,
									description: 'Final reminder before the event',
								},
								{
									name: TemplateType.POST_EVENT,
									icon: PostEventIcon,
									required: false,
									description: 'Sent to guests who attended the event',
								},
							]
						: [],
			},
		],
		[waitlistEnabled, commType],
	)

	const defaultTemplate =
		commType === CommTypeSchema.Values.automated
			? waitlistEnabled
				? TemplateType.WAITLIST
				: TemplateType.CONFIRMATION
			: TemplateType.INVITATION
	const [currentTab] = useQueryState('tab', {
		defaultValue: defaultTemplate,
	})
	const currentTabEnum = TemplateTypeSchema.safeParse(currentTab)
	const result = currentTabEnum.success ? currentTabEnum.data : defaultTemplate

	if (isMobile || (!breakpoint.lg && open)) {
		return (
			<div className="p-6">
				<Sheet>
					<SheetTrigger
						className={buttonVariants({variant: 'default', size: 'icon'})}
					>
						<Menu01Icon className="size-6" />
					</SheetTrigger>
					<SheetContent side="left">
						<ScrollArea className="h-full">
							<div className="flex flex-col gap-2">
								{categories.map(category =>
									category.templates.length > 0 ? (
										<>
											<h3>{category.category}</h3>
											{category.templates.map(template => {
												const templateInUse = templateTypes.includes(
													template.name,
												)
												return (
													<Card
														key={template.name}
														className={cn(
															'relative group-hover:ring-1 group-hover:border-border group-hover:ring-border transition-all',
															template.name === result
																? 'ring-1 !border-primary ring-primary/20'
																: 'ring-transparent',
														)}
													>
														<Link
															key={template.name}
															to={`?commType=${commType}&tab=${template.name}`}
															preventScrollReset
															className="group absolute inset-0 size-full z-10"
														/>
														{templateInUse ? (
															<Tooltip>
																<TooltipTrigger asChild>
																	<CheckmarkBadge01Icon
																		className="size-6 text-emerald-600 absolute top-3 right-3 z-20"
																		variant="solid"
																	/>
																</TooltipTrigger>
																<TooltipContent>
																	{context === 'automated'
																		? 'Automated email in use'
																		: 'Campaign email in use'}
																</TooltipContent>
															</Tooltip>
														) : (
															<Add01Icon
																className="size-6 text-muted-foreground absolute top-3 right-3 z-20"
																variant="solid"
															/>
														)}
														<CardHeader className="flex-row items-center gap-1 !pb-0">
															<template.icon className="size-8 shrink-0" />
															<CardTitle>
																{capitalCase(template.name)}
															</CardTitle>
														</CardHeader>
														<CardContent>{template.description}</CardContent>
													</Card>
												)
											})}
										</>
									) : null,
								)}
							</div>
						</ScrollArea>
					</SheetContent>
				</Sheet>
			</div>
		)
	}

	return (
		<ScrollArea className="col-span-2 border-r p-6 h-full">
			<div className="flex flex-col gap-2">
				{categories.map(category =>
					category.templates.length > 0 ? (
						<Fragment key={category.category}>
							<h3>{category.category}</h3>
							{category.templates.map(template => {
								const templateInUse = templateTypes.includes(template.name)
								return (
									<Card
										key={template.name}
										className={cn(
											'relative group-hover:ring-1 group-hover:border-border group-hover:ring-border transition-all',
											template.name === result
												? 'ring-1 !border-primary ring-primary/20'
												: 'ring-transparent',
											template.name === result || templateInUse
												? 'opacity-100'
												: 'opacity-75',
										)}
									>
										<Link
											key={template.name}
											to={`?commType=${commType}&tab=${template.name}`}
											preventScrollReset
											className="group absolute inset-0 size-full z-10"
										/>
										{templateInUse ? (
											<Tooltip>
												<TooltipTrigger asChild>
													<CheckmarkBadge01Icon
														className="size-6 text-emerald-600 absolute top-3 right-3 z-20"
														variant="solid"
													/>
												</TooltipTrigger>
												<TooltipContent>
													{context === 'automated'
														? 'Automated email in use'
														: 'Campaign email in use'}
												</TooltipContent>
											</Tooltip>
										) : (
											<Add01Icon
												className="size-6 text-muted-foreground absolute top-3 right-3"
												variant="solid"
											/>
										)}

										<CardHeader className="lg:flex-row items-center lg:gap-3 !pb-0">
											<template.icon className="size-8 shrink-0" />
											<CardTitle>{capitalCase(template.name)}</CardTitle>
										</CardHeader>
										<CardContent>{template.description}</CardContent>
									</Card>
								)
							})}
						</Fragment>
					) : null,
				)}
			</div>
		</ScrollArea>
	)
}
