import {useCssSafeId} from '@/hooks/use-css-safe-id'
import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area'
import * as React from 'react'

import {cn} from '@/utils/misc/misc'

const ScrollArea = React.forwardRef<
	React.ElementRef<typeof ScrollAreaPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root> & {
		viewPortClassName?: string
		scrollbarClassName?: string
		equalizePadding?: boolean
		hideOverflow?: boolean
		showScrollbar?: boolean
		fadeStyle?: 'opacity' | 'none'
	}
>(
	(
		{
			className,
			viewPortClassName,
			scrollbarClassName,
			equalizePadding,
			children,
			hideOverflow = true,
			showScrollbar = true,
			fadeStyle = 'opacity',
			...props
		},
		ref,
	) => {
		const uid = useCssSafeId()
		const isHorizontal = props.dir === 'ltr' || props.dir === 'rtl'
		const viewportRef = React.useRef<HTMLDivElement>(null)
		const [scrollState, setScrollState] = React.useState({
			isAtStart: true,
			isAtEnd: true,
		})
		const handleScroll = React.useCallback(() => {
			if (!viewportRef.current) return

			const element = viewportRef.current

			if (isHorizontal) {
				const isAtStart = element.scrollLeft <= 1
				const isAtEnd =
					Math.abs(
						element.scrollWidth - element.clientWidth - element.scrollLeft,
					) <= 1

				setScrollState({isAtStart, isAtEnd})
			} else {
				const isAtStart = element.scrollTop <= 1
				const isAtEnd =
					Math.abs(
						element.scrollHeight - element.clientHeight - element.scrollTop,
					) <= 1

				setScrollState({isAtStart, isAtEnd})
			}
		}, [isHorizontal])

		const checkForOverflow = React.useCallback(
			function () {
				const viewport = viewportRef.current
				if (!viewport) return

				const horizontalOverflow = viewport.scrollWidth > viewport.clientWidth
				const verticalOverflow = viewport.scrollHeight > viewport.clientHeight
				if (
					(isHorizontal && horizontalOverflow) ||
					(!isHorizontal && verticalOverflow)
				)
					setScrollState({isAtStart: true, isAtEnd: false})
			},
			[isHorizontal],
		)

		React.useEffect(() => {
			checkForOverflow()

			window.addEventListener('resize', checkForOverflow)
			return () => window.removeEventListener('resize', checkForOverflow)
		}, [checkForOverflow])

		return (
			<>
				<style>
					{`

  #${uid}.masked-scrollarea-vertical {
    z-index: 1;
    position: relative;
    mask-image: linear-gradient(
      to bottom,
      ${scrollState.isAtStart ? 'rgba(0, 0, 0, 1.0)' : 'transparent'} 0,
      rgba(0, 0, 0, 1.0) 2rem,
      rgba(0, 0, 0, 1) calc(100% - 2rem),
      ${scrollState.isAtEnd ? 'rgba(0, 0, 0, 1.0)' : 'transparent'} 100%
    );
  }

  #${uid}.masked-scrollarea-horizontal {
    z-index: 1;
    position: relative;
    mask-image: linear-gradient(
      to right,
     ${scrollState.isAtStart ? 'rgba(0, 0, 0, 1.0)' : 'transparent'} 0,
      rgba(0, 0, 0, 1.0) 2rem,
      rgba(0, 0, 0, 1) calc(100% - 2rem),
      ${scrollState.isAtEnd ? 'rgba(0, 0, 0, 1.0)' : 'transparent'} 100%
    );
  }`}
				</style>
				<ScrollAreaPrimitive.Root
					ref={ref}
					className={cn(
						className,
						'relative',
						props.dir === 'ltr' || props.dir === 'rtl'
							? hideOverflow
								? equalizePadding
									? 'py-2'
									: 'pb-2'
								: ''
							: hideOverflow
								? equalizePadding
									? 'px-2'
									: 'pr-2'
								: '',
						{'overflow-hidden': hideOverflow},
					)}
					{...props}
				>
					<ScrollAreaPrimitive.Viewport
						ref={viewportRef}
						id={uid}
						className={cn(
							'h-full w-full rounded-[inherit] [&>div]:!flex [&>div]:!h-full [&>div]:!flex-col',
							fadeStyle === 'opacity'
								? props.dir === 'ltr' || props.dir === 'rtl'
									? 'masked-scrollarea-horizontal'
									: 'masked-scrollarea-vertical'
								: '',
							viewPortClassName,
						)}
						onScroll={handleScroll}
					>
						{children}
					</ScrollAreaPrimitive.Viewport>
					<ScrollBar
						orientation={
							props.dir === 'ltr' || props.dir === 'rtl'
								? 'horizontal'
								: 'vertical'
						}
						className={cn(scrollbarClassName, {
							'opacity-0': !showScrollbar,
						})}
					/>
					<ScrollAreaPrimitive.Corner />
				</ScrollAreaPrimitive.Root>
			</>
		)
	},
)
ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName

const ScrollBar = React.forwardRef<
	React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
	React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({className, orientation = 'vertical', ...props}, ref) => (
	<ScrollAreaPrimitive.ScrollAreaScrollbar
		ref={ref}
		orientation={orientation}
		className={cn(
			'flex touch-none select-none transition-colors',
			orientation === 'vertical' &&
				'h-full w-2.5 border-l border-l-transparent p-[1px]',
			orientation === 'horizontal' &&
				'h-2.5 flex-col border-t border-t-transparent p-[1px]',
			className,
		)}
		{...props}
	>
		<ScrollAreaPrimitive.ScrollAreaThumb className="relative flex-1 rounded-full bg-border" />
	</ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName

export {ScrollArea, ScrollBar}
