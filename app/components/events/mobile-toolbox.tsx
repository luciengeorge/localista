import GlobeIcon from '@/components/icons/globe-icon'
import PageIcon from '@/components/icons/page-icon.tsx'
import PenIcon from '@/components/icons/pen-icon.tsx'
import {RocketIcon} from '@/components/icons/rocket_icon'
import {Button} from '@/components/ui/button.tsx'
import {Link} from '@/components/ui/link.tsx'
import {type Route as PagesRoute} from '@/routes/events+/$id+/pages'
import {type PreviewEventConfig} from '@/routes/events+/p.$id+/index.tsx'
import {ArrowLeftDoubleIcon} from '@hugeicons/react'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {toast} from 'sonner'
import {getEventPublicUrl} from '~/app/utils/events/events'
import CopyIcon from '../icons/copy-icon'
import {EnvelopePlusIcon} from '../icons/envelope_plus_icon'
import SpeechBubbleIcon from '../icons/speech-bubble-icon'
import WhatsAppIcon from '../icons/whatsapp-icon'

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

	const renderMainMenu = () => (
		<div className="w-full h-full grid grid-cols-4 grid-rows-1 gap-2 py-2">
			<div className="relative flex items-center gap-2 h-full">
				<Link
					to={`/events/p/${event.id}`}
					target="_blank"
					rel="noreferrer"
					type="button"
					variant="unset"
					size="default"
					className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
				>
					<PageIcon className="size-8 shrink-0" />
					<span className="text-xxs">See event page</span>
				</Link>
				<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
			</div>

			<div className="relative flex items-center gap-2 h-full">
				<Link
					to={`/events/${event.id}/edit`}
					type="button"
					variant="unset"
					size="default"
					className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
				>
					<PenIcon className="size-8 shrink-0" />
					<span className="text-xxs">Edit event details</span>
				</Link>
				<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
			</div>

			<div className="relative flex items-center gap-2 h-full">
				<Button
					variant="ghost"
					className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
					onClick={() => setMenuState('share')}
				>
					<RocketIcon className="size-8 shrink-0" />
					<span className="text-xs">Share</span>
				</Button>
				<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
			</div>

			<div className="flex items-center gap-2 h-full">
				<Button
					variant="ghost"
					className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
					onClick={() => setMenuState('customize')}
				>
					<GlobeIcon className="size-8 shrink-0" />
					<span className="text-xs">Customize</span>
				</Button>
			</div>
		</div>
	)

	const renderShareMenu = () => (
		<div className="w-full h-full grid grid-cols-4 gap-2">
			<div className="flex items-center gap-2 h-full">
				<Button
					type="button"
					variant="default"
					className="w-full h-full !text-xxs xl:!text-xs !p-0 !border-transparent"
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

				<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
			</div>

			<div className="flex items-center gap-2 h-full">
				<Link
					to={`/events/${event.id}/communication`}
					variant="default"
					className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
				>
					<EnvelopePlusIcon className="fill-black size-6 shrink-0" />
					Email
				</Link>
				<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
			</div>

			<div className="flex items-center gap-2 h-full">
				<Link
					to={`sms:?body=${prefilledShareText}`}
					target="_blank"
					rel="noreferrer"
					variant="default"
					className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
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
				<div className="absolute right-0 top-0 h-full w-px bg-muted"></div>
			</div>

			<Link
				to={`https://wa.me/?text=${prefilledShareText}`}
				target="_blank"
				rel="noreferrer"
				variant="default"
				className="w-full h-full !text-xxs xl:!text-xs !flex flex-col justify-center !gap-0 !p-0 !border-transparent"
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
	)

	const renderCustomizeMenu = () => (
		<div className="w-full">
			<p className="text-muted-foreground">Event customization form WIP</p>
		</div>
	)

	const renderCurrentMenu = () => {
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
		<div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur border-t z-50 md:hidden">
			{menuState !== 'main' ? (
				<div className="flex w-full border-b p-2">
					<Button
						variant="ghost"
						size="icon"
						onClick={() => setMenuState('main')}
						className="flex items-center gap-x-2"
					>
						<ArrowLeftDoubleIcon className="size-6" />
						<span className="text-inherit font-unbounded text-xs normal-case">
							{menuState === 'share' ? 'Share' : 'Customize'}
						</span>
					</Button>
				</div>
			) : null}
			<div className="h-20">{renderCurrentMenu()}</div>
		</div>
	)
}
