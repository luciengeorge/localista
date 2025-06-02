import GlobeIcon from '@/components/icons/globe-icon'
import PageIcon from '@/components/icons/page-icon.tsx'
import PenIcon from '@/components/icons/pen-icon.tsx'
import {RocketIcon} from '@/components/icons/rocket_icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {Button} from '@/components/ui/button.tsx'
import {Link} from '@/components/ui/link.tsx'
import {type Route as PagesRoute} from '@/routes/events+/$id+/pages'
import {type PreviewEventConfig} from '@/routes/events+/p.$id+/index.tsx'
import {getEventPublicUrl} from '@/utils/events/events'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {toast} from 'sonner'
import CopyIcon from '../icons/copy-icon'
import {EnvelopePlusIcon} from '../icons/envelope_plus_icon'
import SpeechBubbleIcon from '../icons/speech-bubble-icon'
import WhatsAppIcon from '../icons/whatsapp-icon'
import {EventConfigForm} from './config-form'

type PagesLoaderData = PagesRoute.ComponentProps['loaderData']

interface MobileEventToolboxProps {
	event: PagesLoaderData['event']
	client: PagesLoaderData['client']
	recommendedFonts: PagesLoaderData['recommendedFonts']
	setPreviewEventConfig: (config: PreviewEventConfig) => void
}

export default function MobileEventToolbox({
	event,
	client,
	recommendedFonts,
	setPreviewEventConfig,
}: MobileEventToolboxProps) {
	const [menuState, setMenuState] = useState<'main' | 'share' | 'customize'>(
		'main',
	)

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

	function renderMainMenu() {
		return (
			<div className="w-full h-20 grid grid-cols-4 grid-rows-1 gap-2 py-2">
				<div className="relative flex items-center h-full">
					<Link
						to={`/events/p/${event.id}`}
						target="_blank"
						rel="noreferrer"
						type="button"
						variant="unset"
						size="default"
						className="w-full h-full !text-xxs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
					>
						<PageIcon className="size-11 shrink-0 -mb-1" />
						<span className="text-inherit">See event page</span>
					</Link>
					<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
				</div>

				<div className="relative flex items-center h-full">
					<Link
						to={`/events/${event.id}/edit`}
						type="button"
						variant="unset"
						size="default"
						className="w-full h-full !text-xxs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
					>
						<PenIcon className="size-10 shrink-0" />
						<span className="text-inherit">Edit event details</span>
					</Link>
					<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
				</div>

				<div className="relative flex items-center h-full">
					<Button
						variant="ghost"
						className="w-full h-full !text-xxs !p-0 !border-transparent"
						spanClassName="!flex flex-col justify-center !gap-0"
						onClick={() => setMenuState('share')}
					>
						<RocketIcon className="size-10 shrink-0" />
						<span className="text-inherit">Share</span>
					</Button>
					<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
				</div>

				<div className="flex items-center h-full">
					<Button
						variant="ghost"
						className="w-full h-full !text-xxs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
						spanClassName="!flex flex-col justify-center !gap-0"
						onClick={() => setMenuState('customize')}
					>
						<GlobeIcon className="size-10 shrink-0" />
						<span className="text-inherit">Customize</span>
					</Button>
				</div>
			</div>
		)
	}

	function renderShareMenu() {
		return (
			<>
				<Button
					variant="default"
					size="icon"
					onClick={() => setMenuState('main')}
					className="absolute top-0 right-3 -translate-y-1/2 flex items-center justify-center rounded-full"
				>
					<XMarkIcon className="size-4" />
					<span className="sr-only">Back</span>
				</Button>
				<div className="w-full h-20 grid grid-cols-4 gap-2 py-2 ">
					<div className="relative flex items-center h-full">
						<Button
							type="button"
							variant="unset"
							className="w-full h-full !text-xxs !p-0 !border-transparent"
							spanClassName="!flex flex-col justify-center !gap-0 whitespace-break-spaces leading-none"
							onClick={() => {
								navigator.clipboard.writeText(
									`${window.location.origin}/events/p/${event.id}`,
								)
								toast.success('Event link copied to clipboard')
								toggleShowCopied()
							}}
						>
							<CopyIcon className="size-10 shrink-0" />
							{showCopied ? 'Copied' : 'Copy Link'}
						</Button>

						<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
					</div>

					<div className="relative flex items-center h-full">
						<Link
							to={`/events/${event.id}/communication`}
							variant="unset"
							className="w-full h-full !text-xxs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
						>
							<EnvelopePlusIcon className="fill-black size-6 shrink-0" />
							Email
						</Link>
						<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
					</div>

					<div className="relative flex items-center h-full">
						<Link
							to={`sms:?body=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="unset"
							className="w-full h-full !text-xxs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
							onClick={() => {
								navigator.clipboard.writeText(
									`${window.location.origin}/events/p/${event.id}`,
								)
								toast.success('Event link copied to clipboard')
								toggleShowCopied()
							}}
						>
							<SpeechBubbleIcon className="size-10 shrink-0" />
							SMS
						</Link>
						<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
					</div>

					<div className="relative flex items-center h-full">
						<Link
							to={`https://wa.me/?text=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="unset"
							className="w-full h-full !text-xxs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
							onClick={() => {
								navigator.clipboard.writeText(
									`${window.location.origin}/events/p/${event.id}`,
								)
								toast.success('Event link copied to clipboard')
								toggleShowCopied()
							}}
						>
							<WhatsAppIcon className="size-10 shrink-0" />
							WhatsApp
						</Link>
					</div>
				</div>
			</>
		)
	}
	function renderCustomizeMenu() {
		return (
			<div className="w-full h-fit">
				<EventConfigForm
					event={event}
					recommendedFonts={recommendedFonts}
					setPreviewEventConfig={setPreviewEventConfig}
					onClose={() => setMenuState('main')}
					mobile
				/>
			</div>
		)
	}

	function renderCurrentMenu() {
		switch (menuState) {
			case 'share':
				return renderShareMenu()
			case 'customize':
				return renderCustomizeMenu()
			default:
				return renderMainMenu()
		}
	}

	return (
		<div className="fixed bottom-0 left-0 right-0 bg-background border-t z-50 md:hidden">
			<p className="absolute left-3 top-0 -translate-y-full border tracking-wide bg-background rounded-t-md px-4 uppercase text-xs py-1 font-unbounded">
				Toolbox
			</p>
			<div className="w-full bg-transparent">{renderCurrentMenu()}</div>
		</div>
	)
}
