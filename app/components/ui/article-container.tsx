import {cn} from '@/utils/misc/misc'
import type React from 'react'

export default function ArticleContainer({
	className,
	size = 'default',
	...props
}: React.HTMLAttributes<HTMLDivElement> & {size?: 'default' | 'lg'}) {
	return (
		<div
			{...props}
			className={cn(
				className,
				'mx-auto w-full max-w-[90vw]  p-4 sm:p-6',
				size === 'lg' ? 'sm:max-w-screen-lg' : 'sm:max-w-screen-sm',
			)}
		/>
	)
}
