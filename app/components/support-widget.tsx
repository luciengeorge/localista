import {Button} from '@/components/ui/button'
import {Card, CardContent} from '@/components/ui/card'
import {StarIcon} from '@hugeicons/react'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useIsMobile} from '../hooks/use-mobile'
import {cn} from '../utils/misc/misc'
import SupportIcon from './icons/support-icon'
import WhatsAppIcon from './icons/whatsapp-icon'
import XMarkIcon from './icons/x-mark-icon'
import {Link} from './ui/link'
import {ResponsiveDialog, ResponsiveDialogContent} from './ui/responsive-dialog'

export default function SupportWidget() {
	const autoOpened = useRef<boolean>(false)
	const lifetimeSeconds = useRef<number>(0)
	const isMobile = useIsMobile()
	const feedbackFormLinkRef = useRef<HTMLAnchorElement>(null)
	const [isOpen, setIsOpen] = useState(false)
	const [hoveredRating, setHoveredRating] = useState<number | null>(null)

	const handleOutsideClick = useCallback(
		function (event: MouseEvent) {
			if (isMobile) return
			const target = event.target as HTMLElement
			if (
				target.id !== 'support-widget-card' &&
				!target.closest('#support-widget-card') &&
				target.id !== 'support-widget-button' &&
				!target.closest('#support-widget-button')
			) {
				setIsOpen(false)
			}
		},
		[isMobile],
	)

	useEffect(() => {
		document.addEventListener('click', handleOutsideClick)

		return () => {
			document.removeEventListener('click', handleOutsideClick)
		}
	}, [handleOutsideClick])

	const [showAnimation, setShowAnimation] = useState(false)

	useEffect(() => {
		const interval = setInterval(() => {
			setShowAnimation(true)
			setTimeout(() => setShowAnimation(false), 3000)
		}, 30000)

		return () => clearInterval(interval)
	}, [])

	useEffect(() => {
		const startTime = Date.now()
		const interval = setInterval(() => {
			lifetimeSeconds.current = Math.floor((Date.now() - startTime) / 1000)
			if (!autoOpened.current && lifetimeSeconds.current >= 300) {
				autoOpened.current = true
				setIsOpen(true)
			}
		}, 10000)

		return () => clearInterval(interval)
	}, [])

	function renderSupportInnerContent() {
		return (
			<>
				<h3 className="w-full text-center font-heading text-xl normal-case">
					How are we doing?
				</h3>
				<Link
					ref={feedbackFormLinkRef}
					to="https://form.typeform.com/to/xdrLDho6"
					target="_blank"
					rel="noreferrer"
					variant="unset"
					size="unset"
					className="!flex !flex-row justify-center space-x-1"
				>
					<span className="sr-only">Go to feedback form</span>
					{[1, 2, 3, 4, 5].map(rating => (
						<button
							key={`rating-${rating}`}
							onClick={() => feedbackFormLinkRef.current?.click()}
							onMouseEnter={() => setHoveredRating(rating)}
							onMouseLeave={() => setHoveredRating(null)}
							className="p-1 transition-transform hover:scale-110"
							aria-label={`Rate ${rating} stars`}
						>
							<StarIcon
								className={`size-6 transition-colors ${
									rating <= (hoveredRating ?? 0)
										? 'fill-primary text-primary'
										: 'text-gray-300'
								}`}
							/>
						</button>
					))}
				</Link>

				<p className="text-center text-xs leading-none">
					If you need support, just reach out to us <br /> anytime on{' '}
					<Link
						to="http://wa.me/33610236783"
						variant="unset"
						className="!inline-flex items-center gap-x-1 !px-0 font-medium text-green-500 underline hover:text-green-600"
					>
						<span>Whatsapp</span>
						<WhatsAppIcon className="size-4" />
					</Link>
				</p>
			</>
		)
	}

	return (
		<div className="relative">
			<Button
				id="support-widget-button"
				type="button"
				onClick={() => setIsOpen(true)}
				variant="default"
				size="icon"
				className={cn('rounded-full transition-shadow hover:shadow-lg', {
					'pointer-events-none touch-none opacity-0': isOpen && !isMobile,
					'animate-shadow-pulse': showAnimation,
				})}
				aria-label="Open support widget"
			>
				<SupportIcon className="size-6" />
			</Button>
			{isMobile ? (
				<ResponsiveDialog open={isOpen} onOpenChange={setIsOpen}>
					<ResponsiveDialogContent>
						<div className="flex flex-col gap-y-3 py-6">
							{renderSupportInnerContent()}
						</div>
					</ResponsiveDialogContent>
				</ResponsiveDialog>
			) : isOpen ? (
				<Card
					id="support-widget-card"
					className="absolute right-0 top-0 z-50 w-80 p-4 shadow-xl"
				>
					<CardContent className="flex flex-col gap-y-3 !p-0">
						<Button
							onClick={() => setIsOpen(false)}
							size="icon"
							variant="ghost-destructive"
							className="absolute right-0 top-0"
							aria-label="Close support widget"
						>
							<XMarkIcon className="size-6" />
						</Button>
						{renderSupportInnerContent()}
					</CardContent>
				</Card>
			) : null}
		</div>
	)
}
