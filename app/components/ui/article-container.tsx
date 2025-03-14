import React from 'react'
import {cn} from '~/utils/misc/misc'

export default function ArticleContainer({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			{...props}
			className={cn(
				className,
				'mx-auto w-full max-w-[90vw] sm:max-w-screen-sm p-4 sm:p-6',
			)}
		/>
	)
}
