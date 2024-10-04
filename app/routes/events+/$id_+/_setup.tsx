import {Outlet, useLocation} from '@remix-run/react'
import {Progress} from '~/components/ui/progress'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {cn} from '~/utils/misc'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	return {}
})

export default function Setup() {
	const {pathname} = useLocation()
	const progress = pathname.includes('campaign')
		? 100
		: pathname.includes('templates')
			? 50
			: 0
	return (
		<div className="space-y-10 grow flex flex-col w-full">
			<div className="max-w-screen-md mx-auto relative w-full">
				<div className="absolute -top-2 -left-3 z-10 flex flex-col items-center justify-center gap-3">
					<div className="size-6 bg-primary rounded-full" />
					<span className="text-primary">Guests</span>
				</div>
				<div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center justify-center gap-3">
					<div
						className={cn(
							'size-6 rounded-full',
							progress >= 50 ? 'bg-primary' : 'bg-secondary-200',
						)}
					/>
					<span
						className={cn(
							progress >= 50 ? 'text-primary' : 'text-secondary-900',
						)}
					>
						Templates
					</span>
				</div>
				<div className="absolute -top-2 -right-6 z-10 flex flex-col items-center justify-center gap-3">
					<div
						className={cn(
							'size-6 rounded-full',
							progress >= 100 ? 'bg-primary' : 'bg-secondary-200',
						)}
					/>
					<span
						className={cn(
							progress >= 100 ? 'text-primary' : 'text-secondary-900',
						)}
					>
						Campaign
					</span>
				</div>
				<Progress value={progress} className="transition-all" />
			</div>
			<Outlet />
		</div>
	)
}
