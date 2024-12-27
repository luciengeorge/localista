import React from 'react'
import {cn} from '~/utils/misc'

export default function ArticleContainer({
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			{...props}
			className={cn(
				props.className,
				'mx-auto w-full max-w-[90vw] sm:max-w-screen-sm p-4 sm:p-6',
			)}
		>
			{props.children}
		</div>
	)
}
