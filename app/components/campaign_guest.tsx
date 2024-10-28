import {Mail02Icon} from '@hugeicons/react'
import {Channel, Rsvp} from '@prisma/client'
import {useSearchParams} from '@remix-run/react'
import pluralize from 'pluralize'
import {match} from 'ts-pattern'
import {type LoaderReturnType} from '~/routes/events+/$id_+/campaign_.summary'
import {cn} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {InstagramIcon} from './icons/instagram_icon'
import {LinkedinIcon} from './icons/linkedin_icon'
import {SmsIcon} from './icons/sms_icon'
import {TelegramIcon} from './icons/telegram_icon'
import {TwitterIcon} from './icons/twitter_icon'
import {WhatsappIcon} from './icons/whatsapp_icon'
import {Badge} from './ui/badge'

export function CampaignGuest({
	guest,
}: {
	guest: LoaderReturnType['event']['guests'][number]
}) {
	const contact = guest.contact
	const [searchParams, setSearchParams] = useSearchParams()
	const isSelected = searchParams.get('guestId') === guest.id
	const invitationsSent = guest.communications.filter(
		communication => communication.messageId,
	)
	const badgeVariant =
		guest.rsvp === Rsvp.YES
			? 'success'
			: guest.rsvp === Rsvp.MAYBE
				? 'warning'
				: guest.rsvp === Rsvp.PENDING
					? 'default'
					: 'destructive'

	return (
		<li>
			<button
				className={cn('p-2 bg-white rounded-lg w-full h-full relative', {
					'bg-primary text-white': isSelected,
				})}
				type="button"
				onClick={() => setSearchParams({guestId: guest.id})}
			>
				<Badge
					className="absolute top-1 right-1"
					variant={badgeVariant}
					size="sm"
				>
					{guest.rsvp}
				</Badge>
				<span className="sr-only">
					Select {contact.firstName} {contact.lastName}
				</span>
				<div className="flex items-center gap-3">
					<div className="relative">
						<ContactAvatar
							contact={contact}
							className="size-10 text-secondary-700"
						/>
						<div className="absolute -bottom-1 left-1">
							{match(contact.preferredCommunicationChannel)
								.with(Channel.WHATSAPP, () => <WhatsappIcon />)
								.with(Channel.EMAIL, () => (
									<div className="bg-red-500 rounded-md size-5 flex items-center justify-center">
										<Mail02Icon className="text-white size-4" variant="solid" />
									</div>
								))
								.with(Channel.INSTAGRAM, () => (
									<InstagramIcon className="size-5" />
								))
								.with(Channel.TELEGRAM, () => (
									<TelegramIcon className="size-5" />
								))
								.with(Channel.LINKEDIN, () => (
									<LinkedinIcon className="size-5" />
								))
								.with(Channel.SMS, () => <SmsIcon className="size-5" />)
								.with(Channel.TWITTER, () => <TwitterIcon className="size-5" />)
								.exhaustive()}
						</div>
					</div>
					<div className="flex flex-col items-start my-4">
						<span className="text-left">
							{contact.firstName} {contact.lastName}
						</span>
						<span
							className={cn('text-gray-400 text-xs italic text-left', {
								'text-gray-200': isSelected,
							})}
						>
							{invitationsSent.length === 0
								? 'No invitations sent'
								: `${pluralize('invitation', invitationsSent.length, true)} sent`}
						</span>
					</div>
				</div>
			</button>
		</li>
	)
}
