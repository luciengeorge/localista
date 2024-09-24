import {Alert01Icon, Mail02Icon} from '@hugeicons/react'
import {Channel, TemplateType} from '@prisma/client'
import {Link, useLoaderData, useSearchParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {match} from 'ts-pattern'
import {EmailCampaignPreview} from '~/components/email_campaign_preview'
import {type loader as campaignLoader} from '~/routes/events+/$id_+/campaign'
import {ContactAvatar} from './contact_avatar'
import {InstagramIcon} from './icons/instagram_icon'
import {LinkedinIcon} from './icons/linkedin_icon'
import {SmsIcon} from './icons/sms_icon'
import {TelegramIcon} from './icons/telegram_icon'
import {TwitterIcon} from './icons/twitter_icon'
import {WhatsappIcon} from './icons/whatsapp_icon'
import {buttonVariants} from './ui/button'

export function GuestTemplatePreview() {
	const {event} = useLoaderData<typeof campaignLoader>()
	const {guests, templates, id: eventId} = event
	const [searchParams] = useSearchParams()
	const selectedGuest = guests.find(
		guest => guest.id === searchParams.get('guestId'),
	)
	if (!selectedGuest) {
		return null
	}
	const contact = selectedGuest.contact
	const template = templates.find(
		template =>
			template.channel ===
				selectedGuest.contact.preferredCommunicationChannel &&
			template.type === TemplateType.INVITATION,
	)
	return (
		<div className="flex flex-col h-full">
			<div className="bg-white/50 p-3 rounded-t-lg">
				<div className="flex items-center gap-3">
					<div className="relative">
						<ContactAvatar
							contact={selectedGuest.contact}
							className="size-20"
							fallbackClassName="!text-xl"
						/>
						<div className="absolute bottom-0 left-1">
							{match(contact.preferredCommunicationChannel)
								.with(Channel.WHATSAPP, () => <WhatsappIcon />)
								.with(Channel.EMAIL, () => (
									<div className="bg-red-500 rounded-md size-6 flex items-center justify-center">
										<Mail02Icon className="text-white size-5" variant="solid" />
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
								.with(Channel.SMS, () => <SmsIcon className="size-6" />)
								.with(Channel.TWITTER, () => <TwitterIcon className="size-6" />)
								.exhaustive()}
						</div>
					</div>
					<div>
						<h3 className="text-lg font-semibold">
							{contact.firstName} {contact.lastName}
						</h3>
						<p className="text-sm text-secondary-700">{contact.email}</p>
					</div>
				</div>
			</div>
			<div className="p-3 rounded-lg grow">
				{template ? (
					match(contact.preferredCommunicationChannel)
						.with(Channel.WHATSAPP, () => <div>Whatsapp</div>)
						.with(Channel.EMAIL, () => (
							<EmailCampaignPreview template={template} contact={contact} />
						))
						.with(Channel.INSTAGRAM, () => <div>Instagram</div>)
						.with(Channel.TELEGRAM, () => <div>Telegram</div>)
						.with(Channel.LINKEDIN, () => <div>Linkedin</div>)
						.with(Channel.SMS, () => <div>SMS</div>)
						.with(Channel.TWITTER, () => <div>Twitter</div>)
						.exhaustive()
				) : (
					<div className="flex flex-col items-center justify-center size-full py-6 gap-3">
						<Alert01Icon variant="solid" className="text-amber-500 size-14" />
						<h4 className="text-secondary-700">
							No template was found for{' '}
							{capitalCase(contact.preferredCommunicationChannel)}{' '}
						</h4>
						<Link
							to={`/events/${eventId}/templates/${contact.preferredCommunicationChannel.toLowerCase()}`}
							className={buttonVariants({variant: 'primary'})}
						>
							Create template
						</Link>
					</div>
				)}
			</div>
		</div>
	)
}
