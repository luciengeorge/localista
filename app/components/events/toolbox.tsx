import PageIcon from '@/components/icons/page-icon.tsx'
import {Button} from '@/components/ui/button.tsx'
import {type Route as PagesRoute} from '@/routes/events+/$id+/pages'
import {cn} from '@/utils/misc/misc.ts'
import {ArrowDownDoubleIcon} from '@hugeicons/react'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {toast} from 'sonner'
import CopyIcon from '~/app/components/icons/copy-icon.tsx'
import {EnvelopePlusIcon} from '~/app/components/icons/envelope_plus_icon.tsx'
import PenIcon from '~/app/components/icons/pen-icon.tsx'
import SpeechBubbleIcon from '~/app/components/icons/speech-bubble-icon.tsx'
import WhatsAppIcon from '~/app/components/icons/whatsapp-icon.tsx'
import {Link} from '~/app/components/ui/link.tsx'
import {ScrollArea} from '~/app/components/ui/scroll-area.tsx'
import {useIsMobile} from '~/app/hooks/use-mobile.ts'
import {EventConfigForm} from '~/app/routes/events+/p.$id+/__event_config_form'
import {type PreviewEventConfig} from '~/app/routes/events+/p.$id+/index.tsx'
import {getEventPublicUrl} from '~/app/utils/events/events.ts'

type PagesLoaderData = PagesRoute.ComponentProps['loaderData']

interface EventToolboxProps {
	event: PagesLoaderData['event']
	client: PagesLoaderData['client']
	recommendedFonts: PagesLoaderData['recommendedFonts']
	setPreviewEventConfig: (config: PreviewEventConfig) => void
}

export default function EventToolbox({
	event,
	client,
	recommendedFonts,
	setPreviewEventConfig,
}: EventToolboxProps) {
	const isMobile = useIsMobile()
	const [open, setOpen] = useState(!isMobile)

	const prefilledShareText = encodeURIComponent(
		`Join me at ${event.title}\n\n${convert(event.description || '')}${event.description ? '\n\n' : ''}${getEventPublicUrl(
			{
				eventId: event.id,
				clientSlug: client.slug,
				externalUrl: event.externalLandingPageUrl,
			},
		)}`,
	)

	const [showCopied, setShowCopied] = useState(false)
	function toggleShowCopied() {
		setShowCopied(true)
		setTimeout(() => {
			setShowCopied(false)
		}, 2000)
	}

	return (
		<div
			className={cn(
				'absolute right-0 top-0 h-full lg:relative lg:h-auto w-[45px] bg-accent/50 backdrop-blur transition-all border-l flex-shrink-0',
				{
					'w-[90%] md:w-[300px] xl:w-[375px] bg-accent/85': open,
				},
			)}
		>
			<p
				className={cn(
					'absolute top-20 left-1/2 -translate-x-1/2 [writing-mode:sideways-lr] font-heading text-2xl tracking-widest uppercase',
					{hidden: open},
				)}
			>
				Toolbox
			</p>
			<Button
				type="button"
				variant="default"
				size="icon"
				className={cn(
					'absolute top-1 z-20',
					open ? 'left-1' : 'left-1/2 -translate-x-1/2',
				)}
				onClick={() => setOpen(!open)}
			>
				<ArrowDownDoubleIcon
					className={cn(
						'size-4 transition-transform',
						open ? '-rotate-90' : 'rotate-90',
					)}
				/>
			</Button>
			<ScrollArea className="h-full mt-10">
				<div className={cn('p-4', {hidden: !open})}>
					<h2 className="font-unbounded normal-case text-2xl">Your toolbox</h2>
					<div className="flex flex-col xl:flex-row xl:items-center xl:justify-center gap-2 mt-2">
						<Link
							to={`/events/p/${event.id}`}
							target="_blank"
							rel="noreferrer"
							type="button"
							variant="default"
							size="default"
							className="!flex items-center gap-x-2 !py-5"
						>
							<PageIcon className="size-8 shrink-0" />
							<span className="text-xs">See event page</span>
						</Link>

						<Link
							to={`/events/${event.id}/edit`}
							type="button"
							variant="default"
							size="default"
							className="!flex items-center gap-x-2 !py-5"
						>
							<PenIcon className="size-6 shrink-0" />
							<span className="text-xs">Edit event details</span>
						</Link>
					</div>
					<h3 className="font-unbounded font-medium text-base mt-2">Share</h3>
					<div className="grid grid-cols-4 gap-2 mt-2">
						<Button
							type="button"
							variant="default"
							className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !p-0"
							spanClassName="flex-col !gap-0 whitespace-break-spaces leading-none"
							onClick={() => {
								navigator.clipboard.writeText(
									`${window.location.origin}/events/p/${event.id}`,
								)
								toast.success('Event link copied to clipboard')
								toggleShowCopied()
							}}
						>
							<CopyIcon className="size-8 shrink-0" />
							{showCopied ? 'Copied' : 'Copy Link'}
						</Button>
						<Link
							to={`/events/${event.id}/communication`}
							variant="default"
							className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0"
						>
							<EnvelopePlusIcon className="fill-black size-6 shrink-0" />
							Email
						</Link>
						<Link
							to={`sms:?body=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="default"
							className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0"
							onClick={() => {
								navigator.clipboard.writeText(
									`${window.location.origin}/events/p/${event.id}`,
								)
								toast.success('Event link copied to clipboard')
								toggleShowCopied()
							}}
						>
							<SpeechBubbleIcon className="size-8 shrink-0" />
							SMS
						</Link>
						<Link
							to={`https://wa.me/?text=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="default"
							className="w-full !aspect-square !h-auto !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0"
							onClick={() => {
								navigator.clipboard.writeText(
									`${window.location.origin}/events/p/${event.id}`,
								)
								toast.success('Event link copied to clipboard')
								toggleShowCopied()
							}}
						>
							<WhatsAppIcon className="size-8 shrink-0" />
							WhatsApp
						</Link>
					</div>
					<h3 className="font-unbounded font-medium text-base mt-2">
						Customize
					</h3>
					<EventConfigForm
						event={event}
						recommendedFonts={recommendedFonts}
						setPreviewEventConfig={setPreviewEventConfig}
					/>
				</div>
			</ScrollArea>
		</div>
	)
}
