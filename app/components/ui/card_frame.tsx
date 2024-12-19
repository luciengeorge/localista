import React from 'react'
import {Card} from '~/components/ui/card'
import {isHighLuminance} from '~/utils/colors'
import {cn} from '~/utils/misc'
import {ScrollArea} from './scroll-area'

export default function CardFrame(
	props: React.HTMLAttributes<HTMLDivElement> & {bgColor?: string},
) {
	const {bgColor} = props
	const bgDark = bgColor !== undefined && !isHighLuminance(bgColor)
	return (
		<Card
			{...props}
			className={cn(
				props.className,
				'mx-auto w-full max-w-[90vw] sm:max-w-screen-sm p-4 sm:p-6',
				{'border-transparent shadow-lg shadow-black/05': bgColor},
				{'shadow-white/05': bgDark},
			)}
			style={{backgroundColor: bgColor ?? ''}}
		>
			<ScrollArea className="w-full">{props.children}</ScrollArea>
		</Card>
	)
}
