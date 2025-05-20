import {type loader as eventLoader} from '@/routes/events+/$id+/route'
import {getEventPublicUrl} from '@/utils/events/events'
import {SentIcon} from '@hugeicons/react'
import {convert} from 'html-to-text'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import {Link, useLoaderData} from 'react-router'
import {EnvelopePlusIcon} from '../icons/envelope_plus_icon'
import {SmsIcon} from '../icons/sms_icon'
import {WhatsappIcon} from '../icons/whatsapp_icon'
import {Button} from '../ui/button'
import {Input} from '../ui/input'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from '../ui/responsive-dialog'
import {Separator} from '../ui/separator'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'

export function ShareEventDialog() {
	const {event, client} = useLoaderData<typeof eventLoader>()
	const [copied, setCopied] = useState(false)
	const [open, setOpen] = useQueryState(
		'share',
		parseAsBoolean.withDefault(false),
	)
	const inputRef = useRef<HTMLInputElement>(null)
	const prefilledText = encodeURIComponent(
		`Join me at ${event.title}\n\n${convert(event.description || '')}${event.description ? '\n\n' : ''}${getEventPublicUrl(
			{
				eventId: event.id,
				clientSlug: client.slug,
				externalUrl: event.externalLandingPageUrl,
			},
		)}`,
	)

	const copyToClipboard = useCallback(() => {
		if (inputRef.current) {
			inputRef.current.select()
			inputRef.current.setSelectionRange(0, 99999)
			navigator.clipboard.writeText(inputRef.current.value)
			setCopied(true)
		}
	}, [])

	useEffect(() => {
		if (copied) {
			setTimeout(() => setCopied(false), 1_500)
		}
	}, [copied])

	return (
		<ResponsiveDialog open={open} onOpenChange={setOpen}>
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-center mt-4">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<SentIcon
							className="size-6 text-primary"
							aria-hidden="true"
							variant="solid"
						/>
					</div>
					<div className="text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>Share this event</ResponsiveDialogTitle>
							<ResponsiveDialogDescription>
								Anyone with this link can view your event
							</ResponsiveDialogDescription>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<div className="flex items-center gap-3">
					<Input
						value={getEventPublicUrl({
							eventId: event.id,
							clientSlug: client.slug,
							externalUrl: event.externalLandingPageUrl,
						})}
						readOnly
						ref={inputRef}
					/>

					<Tooltip open={copied}>
						<TooltipTrigger asChild>
							<Button type="button" onClick={copyToClipboard}>
								Copy link
							</Button>
						</TooltipTrigger>
						<TooltipContent>Copied</TooltipContent>
					</Tooltip>
				</div>
				<Separator className="my-4 md:my-0" />
				<div className="space-y-4">
					<div className="text-sm font-medium">Or share on</div>
					<div className="grid gap-6">
						<div className="flex items-center justify-between space-x-4">
							<Link
								className="flex items-center space-x-4"
								to={`https://wa.me/?text=${prefilledText}`}
								target="_blank"
								rel="noreferrer"
							>
								<WhatsappIcon className="size-12" />
								<div>
									<p className="text-sm font-medium leading-none">Whatsapp</p>
									<p className="text-sm text-muted-foreground">
										share link on whatsapp
									</p>
								</div>
							</Link>
						</div>
						<div className="flex items-center justify-between space-x-4">
							<Link
								className="flex items-center space-x-4"
								to={`sms:?body=${prefilledText}`}
								target="_blank"
								rel="noreferrer"
							>
								<SmsIcon className="size-10" />
								<div>
									<p className="text-sm font-medium leading-none">Sms</p>
									<p className="text-sm text-muted-foreground">
										share link via sms
									</p>
								</div>
							</Link>
						</div>
						<div className="flex items-center justify-between space-x-4">
							<Link
								className="flex items-center space-x-4"
								to={`/events/${event.id}/communication`}
							>
								<EnvelopePlusIcon className="size-10" />
								<div>
									<p className="text-sm font-medium leading-none">Emails</p>
									<p className="text-sm text-muted-foreground">
										use our campaign to send this link to your contacts
									</p>
								</div>
							</Link>
						</div>
					</div>
				</div>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
