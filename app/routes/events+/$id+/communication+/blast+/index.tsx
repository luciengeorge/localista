import {Link} from '@remix-run/react'
import {H2} from '~/components/ui/heading'

export default function BlastWelcome() {
	return (
		<div className="flex flex-col">
			<H2>Manage your blast emails</H2>
			<p>
				Select an existing email or{' '}
				<Link to="./new" className="text-primary hover:opacity-75">
					create a new one
				</Link>
			</p>
		</div>
	)
}
