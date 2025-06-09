import {EventConfigForm} from '@/components/events/config-form'
import CopyIcon from '@/components/icons/copy-icon.tsx'
import {EnvelopePlusIcon} from '@/components/icons/envelope_plus_icon.tsx'
import PageIcon from '@/components/icons/page-icon.tsx'
import PenIcon from '@/components/icons/pen-icon.tsx'
import SpeechBubbleIcon from '@/components/icons/speech-bubble-icon.tsx'
import WhatsAppIcon from '@/components/icons/whatsapp-icon.tsx'
import {Button} from '@/components/ui/button.tsx'
import {Link} from '@/components/ui/link.tsx'
import {ScrollArea} from '@/components/ui/scroll-area.tsx'
import {useIsMobile} from '@/hooks/use-mobile.ts'
import {type Route as PagesRoute} from '@/routes/events+/$id+/pages'
import {type PreviewEventConfig} from '@/routes/events+/p.$id+'
import {getEventPublicUrl} from '@/utils/events/events.ts'
import {cn} from '@/utils/misc/misc.ts'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {toast} from 'sonner'
import DoubleChevronLeftIcon from '../icons/double-chevron-left-icon'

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
				'absolute right-0 top-0 hidden h-full w-[45px] flex-shrink-0 border-l bg-accent/50 backdrop-blur transition-all md:block lg:relative lg:h-auto',
				{
					'w-[90%] bg-accent/85 md:w-[300px] xl:w-[375px]': open,
				},
			)}
		>
			<p
				className={cn(
					'absolute left-1/2 top-20 -translate-x-1/2 font-heading text-2xl uppercase tracking-widest [writing-mode:sideways-lr]',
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
				<DoubleChevronLeftIcon
					className={cn('size-4 transition-transform', {'-rotate-180': open})}
				/>
			</Button>
			<ScrollArea className="mt-10 h-full">
				<div className={cn('p-4', {hidden: !open})}>
					<h2 className="font-unbounded text-2xl normal-case">Your toolbox</h2>
					<div className="mt-4 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-center">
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
					<h3 className="mb-2 mt-4 font-unbounded text-base font-medium">
						Share
					</h3>
					<div className="grid grid-cols-4 gap-2">
						<Button
							type="button"
							variant="default"
							className="!aspect-square !h-auto w-full !p-0 !text-xxs xl:!text-xs"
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
							className="!flex !aspect-square !h-auto w-full flex-col justify-center !gap-0 !p-0 !text-xxs xl:!text-xs"
						>
							<EnvelopePlusIcon className="size-6 shrink-0 fill-black" />
							Email
						</Link>
						<Link
							to={`sms:?body=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="default"
							className="!flex !aspect-square !h-auto w-full flex-col justify-center !gap-0 !p-0 !text-xxs xl:!text-xs"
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
							className="!flex !aspect-square !h-auto w-full flex-col justify-center !gap-0 !p-0 !text-xxs xl:!text-xs"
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
					<h3 className="mb-2 mt-4 font-unbounded text-base font-medium">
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
