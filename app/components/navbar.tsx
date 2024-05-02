import {type User} from '@prisma/client'
import {Form, Link} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'

export function Navbar({user}: {user: Pick<User, 'id'> | null}) {
	return (
		<nav className="w-full container py-4">
			<ul className="grow flex items-center justify-end gap-3">
				<li>
					<Link to="/">Home</Link>
				</li>
				{user ? (
					<>
						<li>
							<Link to="/users/new">Add user</Link>
						</li>
						<li>
							<Link to="/integrations">Integrations</Link>
						</li>
						<li>
							<Form method="POST" action="/logout" className="w-full">
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<button
									type="submit"
									className="group text-sm font-semibold text-secondary-700 hover:text-primary-600"
								>
									Logout
								</button>
							</Form>
						</li>
					</>
				) : (
					<li>
						<Link to="/login">Login</Link>
					</li>
				)}
			</ul>
		</nav>
	)
}
