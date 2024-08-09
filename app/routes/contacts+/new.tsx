import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {Dialog, DialogContent} from '~/components/ui/dialog'
import {requireUser} from '~/utils/auth.server'
import {getReferrerRoute} from '~/utils/misc'
import {ContactForm, action} from './__contact_form'

export {action}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	const referrer = getReferrerRoute(request)
	return json({referrer})
}

export default function NewContact() {
	const {referrer} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = useCallback(
		(value: boolean) => {
			setOpen(value)
			if (!value) {
				setTimeout(() => navigate(referrer), 200)
			}
		},
		[navigate, referrer],
	)

	useEffect(() => {
		setOpen(true)
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90%] overflow-scroll max-w-4xl">
				<ContactForm referrer={referrer} />
			</DialogContent>
		</Dialog>
	)
}
