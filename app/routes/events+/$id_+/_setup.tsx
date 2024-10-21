import {Link, Outlet, useLocation} from '@remix-run/react'
import {Progress} from '~/components/ui/progress'

import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {cn} from '~/utils/misc'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return {}
}

export const meta: MetaFunction = () => []

export default function Setup() {
	const {pathname} = useLocation()
	const progress = pathname.includes('campaign')
		? 100
		: pathname.includes('templates')
			? 50
			: 0

	if (
		!pathname.includes('guests') &&
		!pathname.includes('campaign') &&
		!pathname.includes('templates')
	) {
		return <Outlet />
	}

	return (
		<div className="space-y-10 grow flex flex-col w-full">
			<div className="max-w-screen-md mx-auto relative w-full">
				<Link
					className="absolute -top-2 -left-3 z-10 flex flex-col items-center justify-center gap-3"
					to="./guests"
				>
					<div className="size-6 bg-primary rounded-full flex items-center justify-center">
						<div className="size-3 bg-white rounded-full" />
					</div>
					<span className="text-primary">Guests</span>
				</Link>
				<Link
					className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center justify-center gap-3"
					to="./templates"
				>
					<div
						className={cn(
							'size-6 rounded-full flex items-center justify-center',
							progress >= 50 ? 'bg-primary' : 'bg-secondary-200',
						)}
					>
						<div
							className={cn(
								'size-3 rounded-full',
								progress >= 50 ? 'bg-white' : 'bg-transparent',
							)}
						/>
					</div>
					<span
						className={cn(
							progress >= 50 ? 'text-primary' : 'text-secondary-900',
						)}
					>
						Templates
					</span>
				</Link>
				<Link
					className="absolute -top-2 -right-6 z-10 flex flex-col items-center justify-center gap-3"
					to="./campaign"
				>
					<div
						className={cn(
							'size-6 rounded-full flex items-center justify-center',
							progress >= 100 ? 'bg-primary' : 'bg-secondary-200',
						)}
					>
						<div
							className={cn(
								'size-3 rounded-full',
								progress >= 100 ? 'bg-white' : 'bg-transparent',
							)}
						/>
					</div>
					<span
						className={cn(
							progress >= 100 ? 'text-primary' : 'text-secondary-900',
						)}
					>
						Campaign
					</span>
				</Link>
				<Progress value={progress} className="transition-all" />
			</div>
			<Outlet />
		</div>
	)
}
