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
			<div className="grid h-20 w-full grid-cols-4 grid-rows-1 gap-2 py-2">
				<div className="relative flex h-full items-center">
					<Link
						to={`/events/p/${event.id}`}
						target="_blank"
						rel="noreferrer"
						type="button"
						variant="unset"
						size="default"
						className="!flex h-full w-full flex-col justify-center !gap-0 !border-transparent !p-0 !text-xxs"
					>
						<PageIcon className="-mb-1 size-11 shrink-0" />
						<span className="c-text-inherit">See event page</span>
					</Link>
					<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
				</div>

				<div className="relative flex h-full items-center">
					<Link
						to={`/events/${event.id}/edit`}
						type="button"
						variant="unset"
						size="default"
						className="!flex h-full w-full flex-col justify-center !gap-0 !border-transparent !p-0 !text-xxs"
					>
						<PenIcon className="size-10 shrink-0" />
						<span className="c-text-inherit">Edit event details</span>
					</Link>
					<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
				</div>

				<div className="relative flex h-full items-center">
					<Button
						variant="ghost"
						className="h-full w-full !border-transparent !p-0 !text-xxs"
						spanClassName="!flex flex-col justify-center !gap-0"
						onClick={() => setMenuState('share')}
					>
						<RocketIcon className="size-10 shrink-0" />
						<span className="c-text-inherit">Share</span>
					</Button>
					<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
				</div>

				<div className="flex h-full items-center">
					<Button
						variant="ghost"
						className="!flex h-full w-full flex-col justify-center !gap-0 !border-transparent !p-0 !text-xxs"
						spanClassName="!flex flex-col justify-center !gap-0"
						onClick={() => setMenuState('customize')}
					>
						<GlobeIcon className="size-10 shrink-0" />
						<span className="c-text-inherit">Customize</span>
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
					className="absolute right-3 top-0 flex -translate-y-1/2 items-center justify-center rounded-full"
				>
					<XMarkIcon className="size-4" />
					<span className="sr-only">Back</span>
				</Button>
				<div className="grid h-20 w-full grid-cols-4 gap-2 py-2">
					<div className="relative flex h-full items-center">
						<Button
							type="button"
							variant="unset"
							className="h-full w-full !border-transparent !p-0 !text-xxs"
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

					<div className="relative flex h-full items-center">
						<Link
							to={`/events/${event.id}/communication`}
							variant="unset"
							className="!flex h-full w-full flex-col justify-center !gap-0 !border-transparent !p-0 !text-xxs"
						>
							<EnvelopePlusIcon className="size-6 shrink-0 fill-black" />
							Email
						</Link>
						<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
					</div>

					<div className="relative flex h-full items-center">
						<Link
							to={`sms:?body=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="unset"
							className="!flex h-full w-full flex-col justify-center !gap-0 !border-transparent !p-0 !text-xxs"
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

					<div className="relative flex h-full items-center">
						<Link
							to={`https://wa.me/?text=${prefilledShareText}`}
							target="_blank"
							rel="noreferrer"
							variant="unset"
							className="!flex h-full w-full flex-col justify-center !gap-0 !border-transparent !p-0 !text-xxs"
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
			<div className="h-fit w-full">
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
		<div className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
			<p className="absolute left-3 top-0 -translate-y-full rounded-t-md border bg-background px-4 py-1 font-unbounded text-xs uppercase tracking-wide">
				Toolbox
			</p>
			<div className="w-full bg-transparent">{renderCurrentMenu()}</div>
		</div>
	)
}
