import {Menu01Icon} from '@hugeicons/react'
import {TemplateType} from '@prisma/client'
import {Link} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useMemo} from 'react'
import {useIsMobile} from '~/hooks/use-mobile'
import {TemplateTypeSchema} from '~/routes/events+/$id+/campaign+/$slug'
import {cn} from '~/utils/misc'
import {FollowUpIcon} from './icons/follow-up-icon'
import {GuestApprovedIcon} from './icons/guest-approved-icon'
import {GuestPendingIcon} from './icons/guest-pending-icon'
import {GuestRejectedIcon} from './icons/guest-rejected-icon'
import {LocalistaEnvelope} from './icons/localista_envelope'
import {PostEventIcon} from './icons/post-event-icon'
import {ReminderIcon} from './icons/reminder-icon'
import {buttonVariants} from './ui/button'
import {Card, CardContent, CardHeader, CardTitle} from './ui/card'
import {Sheet, SheetContent, SheetTrigger} from './ui/sheet'

export function TemplateNav({waitlistEnabled}: {waitlistEnabled: boolean}) {
	const isMobile = useIsMobile()
	const categories = useMemo(
		() => [
			{
				category: 'Required',
				templates: waitlistEnabled
					? [
							{
								template: TemplateType.WAITLIST,
								icon: GuestPendingIcon,
								required: true,
								description: 'Sent to guests who sign up for the waitlist',
							},
							{
								template: TemplateType.APPROVED,
								icon: GuestApprovedIcon,
								required: true,
								description: 'Sent to guests who are approved',
							},
							{
								template: TemplateType.REJECTED,
								icon: GuestRejectedIcon,
								required: true,
								description: 'Sent to guests who are rejected',
							},
						]
					: [],
			},
			{
				category: 'Optional',
				templates: [
					{
						template: TemplateType.INVITATION,
						icon: LocalistaEnvelope,
						required: false,
						description: 'Sent to all guests',
					},
					{
						template: TemplateType.FOLLOW_UP,
						icon: FollowUpIcon,
						required: false,
						description: "No response yet? Let's follow up!",
					},
					{
						template: TemplateType.REMINDER,
						icon: ReminderIcon,
						required: false,
						description: 'Final reminder before the event',
					},
					{
						template: TemplateType.POST_EVENT,
						icon: PostEventIcon,
						required: false,
						description: 'Sent to guests who attended the event',
					},
				],
			},
		],
		[waitlistEnabled],
	)
	const defaultTemplate = waitlistEnabled
		? TemplateType.WAITLIST
		: TemplateType.INVITATION
	const [currentTab] = useQueryState('tab', {
		defaultValue: defaultTemplate,
	})
	const currentTabEnum = TemplateTypeSchema.safeParse(currentTab)
	const result = currentTabEnum.success ? currentTabEnum.data : defaultTemplate

	if (isMobile) {
		return (
			<div className="p-6">
				<Sheet>
					<SheetTrigger
						className={buttonVariants({variant: 'default', size: 'icon'})}
					>
						<Menu01Icon className="size-6" />
					</SheetTrigger>
					<SheetContent side="left">
						<div className="flex flex-col gap-2">
							{categories.map(category =>
								category.templates.length > 0 ? (
									<>
										<h3>{category.category}</h3>
										{category.templates.map(template => (
											<Link
												key={template.template}
												to={`?tab=${template.template}`}
												reloadDocument
												className="group"
											>
												<Card
													className={cn(
														'group-hover:ring-1 group-hover:border-border group-hover:ring-border transition-all',
														template.template === result
															? 'ring-1 !border-primary ring-primary/20'
															: 'ring-transparent',
													)}
												>
													<CardHeader className="flex-row items-center gap-1 !pb-0">
														<template.icon className="size-8 shrink-0" />
														<CardTitle>
															{capitalCase(template.template)}
														</CardTitle>
													</CardHeader>
													<CardContent>{template.description}</CardContent>
												</Card>
											</Link>
										))}
									</>
								) : null,
							)}
						</div>
					</SheetContent>
				</Sheet>
			</div>
		)
	}

	return (
		<div className="col-span-2 border-r p-6">
			<div className="flex flex-col gap-2">
				{categories.map(category =>
					category.templates.length > 0 ? (
						<>
							<h3>{category.category}</h3>
							{category.templates.map(template => (
								<Link
									key={template.template}
									to={`?tab=${template.template}`}
									reloadDocument
									className="group"
								>
									<Card
										className={cn(
											'group-hover:ring-1 group-hover:border-border group-hover:ring-border transition-all',
											template.template === result
												? 'ring-1 !border-primary ring-primary/20'
												: 'ring-transparent',
										)}
									>
										<CardHeader className="flex-row items-center gap-3 !pb-0">
											<template.icon className="size-8 shrink-0" />
											<CardTitle>{capitalCase(template.template)}</CardTitle>
										</CardHeader>
										<CardContent>{template.description}</CardContent>
									</Card>
								</Link>
							))}
						</>
					) : null,
				)}
			</div>
		</div>
	)
}
