import {Alert01Icon, Cancel01Icon, Mail02Icon} from '@hugeicons/react'
import {Channel} from '@prisma/client'
import {Await, Link, useLoaderData, useSearchParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {Suspense, useEffect, useState} from 'react'
import {match} from 'ts-pattern'
import {EmailCampaignPreview} from '~/components/email_campaign_preview'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type loader as campaignLoader} from '~/routes/events+/$id_+/campaign_.summary'
import {cn} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {InstagramIcon} from './icons/instagram_icon'
import {LinkedinIcon} from './icons/linkedin_icon'
import {SmsIcon} from './icons/sms_icon'
import {TelegramIcon} from './icons/telegram_icon'
import {TwitterIcon} from './icons/twitter_icon'
import {WhatsappIcon} from './icons/whatsapp_icon'
import {Badge} from './ui/badge'
import {buttonVariants} from './ui/button'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from './ui/sheet'

export function GuestTemplatePreview() {
	const {selectedContact, selectedGuest} =
		useLoaderData<typeof campaignLoader>()
	const [, setSearchParams] = useSearchParams()
	const [open, setOpen] = useState(false)
	const breakpoint = useBreakpoint()

	useEffect(() => {
		if (breakpoint.lg) {
			setOpen(false)
		}
	}, [breakpoint.lg])

	return (
		<Suspense fallback={<div>Loading...</div>}>
			<Await resolve={selectedContact} errorElement={<div>Error</div>}>
				{contact =>
					!contact || !selectedGuest ? null : (
						<Sheet open={open} onOpenChange={setOpen}>
							<div className="flex flex-col h-full">
								<div className="bg-white/50 p-3 rounded-t-lg relative">
									<button
										type="button"
										className="absolute lg:hidden top-3 right-3"
										onClick={() =>
											setSearchParams(prev => {
												prev.delete('guestId')
												return prev
											})
										}
									>
										<span className="sr-only">close</span>
										<Cancel01Icon className="size-4 text-gray-500 hover:text-black" />
									</button>
									<div className="flex items-end justify-between gap-3">
										<div className="flex items-center gap-3">
											<div className="relative">
												<ContactAvatar
													contact={contact}
													className="size-20"
													fallbackClassName="!text-xl"
												/>
												<div className="absolute bottom-0 left-1">
													{match(selectedGuest.channel)
														.with(Channel.WHATSAPP, () => <WhatsappIcon />)
														.with(Channel.EMAIL, () => (
															<div className="bg-red-500 rounded-md size-6 flex items-center justify-center">
																<Mail02Icon
																	className="text-white size-5"
																	variant="solid"
																/>
															</div>
														))
														.with(Channel.INSTAGRAM, () => (
															<InstagramIcon className="size-6" />
														))
														.with(Channel.TELEGRAM, () => (
															<TelegramIcon className="size-6" />
														))
														.with(Channel.LINKEDIN, () => (
															<LinkedinIcon className="size-6" />
														))
														.with(Channel.SMS, () => (
															<SmsIcon className="size-6" />
														))
														.with(Channel.TWITTER, () => (
															<TwitterIcon className="size-6" />
														))
														.exhaustive()}
												</div>
											</div>
											<div>
												<h3 className="text-lg font-semibold">
													{contact.firstName} {contact.lastName}
												</h3>
												<p className="text-sm text-secondary-700">
													{contact.email}
												</p>
											</div>
										</div>
										<SheetTrigger
											className={cn(
												'lg:hidden',
												buttonVariants({variant: 'default'}),
											)}
										>
											See details
										</SheetTrigger>
									</div>
								</div>
								<div className="p-3 rounded-lg grow space-y-3">
									{match(selectedGuest.channel)
										.with(Channel.WHATSAPP, () => <div>Whatsapp</div>)
										.with(Channel.EMAIL, () => (
											<EmailCampaignPreview contact={contact} />
										))
										.otherwise(channel => (
											<div className="flex flex-col items-center justify-center size-full py-6 gap-3">
												<Alert01Icon
													variant="solid"
													className="text-amber-500 size-14"
												/>
												<h4 className="text-secondary-700">
													At the moment, we don't support {capitalCase(channel)}{' '}
													communication.
												</h4>
											</div>
										))}
								</div>
							</div>

							<SheetContent side="bottom" className="lg:hidden">
								<SheetHeader className="mb-6">
									<SheetTitle className="flex items-app/components/selected_campaign_guest.tsxcenter gap-3">
										<ContactAvatar contact={contact} className="size-14" />
										{contact?.firstName} {contact.lastName}
									</SheetTitle>
									<SheetDescription>About the contact</SheetDescription>
								</SheetHeader>
								<div className="flex flex-col gap-3">
									<div className="flex justify-between gap-x-3">
										<span className="font-semibold">Email</span>
										<span>{contact.email}</span>
									</div>
									<div className="flex justify-between gap-x-3">
										<span className="font-semibold">Phone Number</span>
										<span>{contact.phone || 'N/A'}</span>
									</div>
									<div className="flex justify-between gap-x-3">
										<span className="font-semibold">Instagram</span>
										{contact.instagramHandle ? (
											<Link
												to={`https://instagram.com/${
													contact.instagramHandle?.startsWith('@')
														? contact.instagramHandle.slice(1)
														: contact.instagramHandle
												}`}
												target="_blank"
											>
												{contact.instagramHandle?.startsWith('@')
													? contact.instagramHandle
													: `@${contact.instagramHandle}`}
											</Link>
										) : (
											<span>N/A</span>
										)}
									</div>
									<div className="flex justify-between gap-x-3">
										<span className="font-semibold">Preferred Channel</span>
										<span>{contact.preferredCommunicationChannel}</span>
									</div>
									<div className="flex flex-col">
										<span className="font-semibold">Tags</span>
										<div className="flex flex-wrap gap-3">
											{contact.contactTags.length > 0 ? (
												contact.contactTags.map(contactTag => (
													<Badge key={contactTag.id}>
														{contactTag.tag.name}
													</Badge>
												))
											) : (
												<span>No tags</span>
											)}
										</div>
									</div>
								</div>
							</SheetContent>
						</Sheet>
					)
				}
			</Await>
		</Suspense>
	)
}
