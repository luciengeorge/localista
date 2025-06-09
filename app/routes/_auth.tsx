import {BorderTrail} from '@/components/ui/border-trail'
import {cn} from '@/utils/misc/misc'
import {Outlet} from 'react-router'
import {type Route} from './+types/_auth'

export const meta: Route.MetaFunction = () => []

export default function Auth() {
	return (
		<div className="flex h-full w-full items-center justify-center">
			<div className="flex min-h-full w-full flex-col items-center justify-center">
				<main
					className={cn(
						'relative flex w-full max-w-full flex-col items-center gap-6 rounded-md border bg-accent p-5 md:w-1/2 lg:w-2/5 xl:w-1/3 2xl:w-1/4',
					)}
				>
					<Outlet />
					<BorderTrail
						className="bg-gradient-to-l from-primary-200 via-primary-500 to-primary-200"
						size={120}
					/>
				</main>
			</div>
		</div>
	)
}
