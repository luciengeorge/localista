import {type HugeiconsProps} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import * as React from 'react'
import {Button, buttonVariants} from '~/components/ui/button'
import {cn} from '~/utils/misc/misc'
type ArrayOfLength<
	N extends number,
	T,
	R extends any[] = [],
> = R['length'] extends N ? R : ArrayOfLength<N, T, [T, ...R]>

interface EmptyStateProps {
	title: string
	description: string
	icons:
		| ArrayOfLength<
				3,
				React.FC<
					Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
				>
		  >
		| ArrayOfLength<
				1,
				React.FC<
					Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
				>
		  >
	action?:
		| {
				label: string
				to: string
				type: 'link'
				className?: string
		  }
		| {
				label: string
				onClick: () => void
				type: 'button'
				className?: string
		  }
	className?: string
}

export function EmptyState({
	title,
	description,
	icons,
	action,
	className,
}: EmptyStateProps) {
	return (
		<div
			className={cn(
				'bg-background border-border hover:border-border/80 text-center',
				'border-2 border-dashed rounded-xl p-14 w-full max-w-[620px]',
				'group hover:bg-accent transition duration-500 hover:duration-200',
				className,
			)}
		>
			<div className="flex justify-center isolate">
				{icons.length === 3 ? (
					<>
						<div className="bg-background size-12 grid place-items-center rounded-xl relative left-2.5 top-1.5 -rotate-6 shadow-lg ring-1 ring-border group-hover:-translate-x-5 group-hover:-rotate-12 group-hover:-translate-y-0.5 transition duration-500 group-hover:duration-200">
							{React.createElement(icons[0], {
								className: 'size-6 text-muted-foreground',
							})}
						</div>
						<div className="bg-background size-12 grid place-items-center rounded-xl relative z-10 shadow-lg ring-1 ring-border group-hover:-translate-y-0.5 transition duration-500 group-hover:duration-200">
							{React.createElement(icons[1], {
								className: 'size-6 text-muted-foreground',
							})}
						</div>
						<div className="bg-background size-12 grid place-items-center rounded-xl relative right-2.5 top-1.5 rotate-6 shadow-lg ring-1 ring-border group-hover:translate-x-5 group-hover:rotate-12 group-hover:-translate-y-0.5 transition duration-500 group-hover:duration-200">
							{React.createElement(icons[2], {
								className: 'size-6 text-muted-foreground',
							})}
						</div>
					</>
				) : (
					<div className="bg-background size-12 grid place-items-center rounded-xl shadow-lg ring-1 ring-border group-hover:-translate-y-0.5 transition duration-500 group-hover:duration-200">
						{icons[0]
							? React.createElement(icons[0], {
									className: 'size-6 text-muted-foreground',
								})
							: null}
					</div>
				)}
			</div>
			<h2 className="text-foreground font-medium mt-6">{title}</h2>
			<p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
				{description}
			</p>
			{action?.type === 'link' ? (
				<Link
					to={action.to}
					className={cn(
						buttonVariants({variant: 'default'}),
						'mt-4',
						'shadow-sm active:shadow-none',
						action.className,
					)}
				>
					{action.label}
				</Link>
			) : action?.type === 'button' ? (
				<Button
					onClick={action.onClick}
					variant="default"
					className={cn('mt-4 shadow-sm active:shadow-none', action.className)}
				>
					{action.label}
				</Button>
			) : null}
		</div>
	)
}
