import {type MetaFunction} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {BorderTrail} from '~/components/ui/border-trail'
import {cn} from '~/utils/misc/misc'

export const meta: MetaFunction = () => []

export default function Auth() {
	return (
		<div className="flex w-full items-center justify-center h-full">
			<div className="flex min-h-full w-full flex-col items-center justify-center">
				<main
					className={cn(
						'flex flex-col max-w-full items-center rounded-md p-5 border bg-accent gap-6 w-full md:w-1/2 lg:w-2/5 xl:w-1/3 2xl:w-1/4 relative',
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
