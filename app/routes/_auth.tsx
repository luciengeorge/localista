import {type MetaFunction} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import clsx from 'clsx'
import borderAssetUrl from '~/assets/images/border.svg'

export const meta: MetaFunction = () => []

export default function Auth() {
	return (
		<div className="full-screen-h flex w-screen items-center justify-center h-screen">
			<div className="flex min-h-full w-full min-w-full flex-col items-center justify-center px-6 py-12 lg:px-8">
				<main
					className={clsx(
						'flex min-w-full flex-col items-center rounded-md p-5 border-[20px] md:min-w-96 gap-6',
					)}
					style={{borderImage: `url(${borderAssetUrl}) stretch 40`}}
				>
					<Outlet />
				</main>
			</div>
		</div>
	)
}
