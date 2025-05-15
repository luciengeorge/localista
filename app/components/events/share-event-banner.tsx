import {getEventPublicUrl} from '@/utils/events/events'
import {cn} from '@/utils/misc/misc'
import {Link01Icon, SentIcon} from '@hugeicons/react'
import {convert} from 'html-to-text'
import {useCallback, useEffect, useRef, useState} from 'react'
import {Link} from 'react-router'
import {type Client, type Event} from '~/prisma/client'
import {EnvelopePlusIcon} from '../icons/envelope_plus_icon'
import {SmsIcon} from '../icons/sms_icon'
import {WhatsappIcon} from '../icons/whatsapp_icon'
import {Button} from '../ui/button'
import {Card, CardContent} from '../ui/card'
import {Input} from '../ui/input'
import {Separator} from '../ui/separator'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'

interface ShareEventBannerProps {
	event: Pick<Event, 'id' | 'title' | 'description' | 'externalLandingPageUrl'>
	client: Pick<Client, 'slug'>
	title?: string
	className?: string
}

export function ShareEventBanner({
	event,
	title,
	client,
	className,
}: ShareEventBannerProps) {
	const [copied, setCopied] = useState(false)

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
		<Card className={cn('w-fit', className)}>
			<CardContent
				className="flex flex-col md:flex-row items-center gap-6"
				noHeader
			>
				<div className="flex flex-col gap-2">
					<div className="flex items-center gap-4">
						<div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
							<SentIcon
								className="size-6 text-primary"
								aria-hidden="true"
								variant="solid"
							/>
						</div>
						<div>
							<h2 className="text-lg font-semibold">
								{title ?? 'Share this event'}
							</h2>
							<p className="text-sm text-muted-foreground">
								Anyone with this link can view your event
							</p>
						</div>
					</div>

					<div className="flex items-center gap-2">
						<Input
							value={getEventPublicUrl({
								eventId: event.id,
								clientSlug: client.slug,
								externalUrl: event.externalLandingPageUrl,
							})}
							readOnly
							ref={inputRef}
							className="w-full md:w-80"
							hidden
						/>
						<Tooltip open={copied}>
							<TooltipTrigger asChild>
								<Button type="button" onClick={copyToClipboard}>
									<Link01Icon className="size-4" />
									copy link
								</Button>
							</TooltipTrigger>
							<TooltipContent>Copied</TooltipContent>
						</Tooltip>
					</div>
				</div>

				<Separator
					className="hidden md:block h-12 w-px"
					orientation="vertical"
				/>

				<Separator className="md:hidden w-full h-px" />

				<div className="flex flex-col">
					<p className="text-sm font-medium text-muted-foreground">
						Or share on
					</p>
					<div className="grow flex items-center gap-x-6 md:gap-x-12">
						<Link
							className="flex flex-col items-center"
							to={`https://wa.me/?text=${prefilledText}`}
							target="_blank"
							rel="noreferrer"
						>
							<WhatsappIcon className="size-12" />
							<span className="text-xs font-medium mt-1">Whatsapp</span>
						</Link>

						<Link
							className="flex flex-col items-center"
							to={`sms:?body=${prefilledText}`}
							target="_blank"
							rel="noreferrer"
						>
							<SmsIcon className="size-10" />
							<span className="text-xs font-medium mt-1">SMS</span>
						</Link>

						<Link
							className="flex flex-col items-center"
							to={`/events/${event.id}/communication`}
						>
							<EnvelopePlusIcon className="size-10" />
							<span className="text-xs font-medium mt-1">Emails</span>
						</Link>
					</div>
				</div>
			</CardContent>
		</Card>
	)
}
