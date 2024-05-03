import {
	ArrowLeftStartOnRectangleIcon,
	CodeBracketIcon,
} from '@heroicons/react/24/outline'
import {type User} from '@prisma/client'
import {Form, Link} from '@remix-run/react'
import clsx from 'clsx'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {CustomersLogo} from './customers_logo'
import {DoubleArrowsRight} from './double_arrows_right'
import {Logo} from './logo'

export function Navbar({user}: {user: Pick<User, 'id'> | null}) {
	const [expanded, setExpanded] = useState(false)
	if (!user) {
		return null
	}

	return (
		<nav
			className={clsx(
				'py-8 px-0 border-r transform-gpu transition-all overflow-hidden flex flex-col justify-between h-screen',
				{
					'w-28': !expanded,
					'w-72': expanded,
				},
			)}
		>
			<ul className="grow flex flex-col transform-gpu transition-all items-start justify-start gap-8">
				<li className="p-0">
					<Link to="/" className="w-28 flex items-center justify-center">
						<Logo />
					</Link>
				</li>
				<li className="p-0">
					<button type="button" onClick={() => setExpanded(prev => !prev)}>
						<span className="sr-only">Expand navbar</span>
						<div className="w-28 flex items-center justify-center">
							<DoubleArrowsRight
								className={clsx({
									'scale-x-[-1]': expanded,
								})}
							/>
						</div>
					</button>
				</li>
				<li className="p-0">
					<Link
						to="/users/new"
						className="flex items-end justify-center gap-8 group"
					>
						<div className="w-28 flex items-center justify-center">
							<CustomersLogo />
						</div>
						<span>Customers</span>
					</Link>
				</li>
				<li className="p-0">
					<Link
						to="/integrations"
						className="flex items-end justify-center gap-8 group"
					>
						<div className="w-28 flex items-center justify-center">
							<CodeBracketIcon className="w-6 text-secondary-300 group-hover:text-primary-600" />
						</div>
						<span>Integrations</span>
					</Link>
				</li>
			</ul>
			<ul className="flex flex-col transform-gpu transition-all items-start justify-start gap-8">
				<li className="p-0">
					<Form
						method="POST"
						action="/logout"
						className="flex items-end justify-center gap-8 group"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<button
							type="submit"
							className="group text-sm font-semibold text-secondary-700 hover:text-primary-600 w-full flex items-end justify-center gap-8 group"
						>
							<div className="w-28 flex items-center justify-center">
								<ArrowLeftStartOnRectangleIcon className="w-6 text-secondary-300 group-hover:text-primary-600" />
							</div>
							Logout
						</button>
					</Form>
				</li>
			</ul>
		</nav>
	)
}
