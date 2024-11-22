import {SentIcon} from '@hugeicons/react'
import {Link, useLoaderData} from '@remix-run/react'
import {convert} from 'html-to-text'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import {type loader as eventLoader} from '~/routes/events+/$id+/index'
import {getEventPublicUrl} from '~/utils/misc'
import {EnvelopePlusIcon} from './icons/envelope_plus_icon'
import {SmsIcon} from './icons/sms_icon'
import {WhatsappIcon} from './icons/whatsapp_icon'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from './ui/dialog'
import {Input} from './ui/input'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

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
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<SentIcon className="h-6 w-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Share event</DialogTitle>
						</DialogHeader>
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
					<TooltipProvider>
						<Tooltip open={copied}>
							<TooltipTrigger asChild>
								<Button type="button" onClick={copyToClipboard}>
									Copy
								</Button>
							</TooltipTrigger>
							<TooltipContent>Copied</TooltipContent>
						</Tooltip>
					</TooltipProvider>
				</div>
				<DialogFooter className="!flex-col gap-1">
					<div className="flex items-center justify-between">
						<h5 className="text-sm">or share on</h5>
						<Link
							to={`/events/p/${event.id}`}
							className={buttonVariants({variant: 'default'})}
							target="_blank"
						>
							preview rsvp
						</Link>
					</div>
					<div className="flex gap-1 !ml-0">
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<Link
										to={`https://wa.me/?text=${prefilledText}`}
										target="_blank"
										className="flex flex-col items-center justify-between gap-1 h-full"
									>
										<WhatsappIcon className="size-12" />
										<span className="text-sm">WhatsApp</span>
									</Link>
								</TooltipTrigger>
								<TooltipContent>Share on WhatsApp</TooltipContent>
							</Tooltip>
						</TooltipProvider>
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<Link
										to={`sms:?body=${prefilledText}`}
										target="_blank"
										className="flex flex-col items-center justify-between gap-1 h-full"
									>
										<SmsIcon className="size-12" />
										<span className="text-sm">SMS</span>
									</Link>
								</TooltipTrigger>
								<TooltipContent>Share via SMS</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					</div>
					<h5 className="text-sm !ml-0">
						Or send automated follow ups via email.
					</h5>
					<Link to={`/events/${event.id}/campaign`}>
						<span className="sr-only">Create email campaign</span>
						<EnvelopePlusIcon className="size-12" />
					</Link>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
