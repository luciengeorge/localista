import {Form} from '~/components/forms'
import {Button} from '~/components/ui/button'

export async function loader() {
	return {}
}

export async function action() {
	// @ts-expect-error
	throw new Error('This is a test error')
	return {}
}

export default function Error() {
	return (
		<div>
			<h1>Error Route</h1>
			<Form method="POST">
				<Button type="submit">Send Error</Button>
			</Form>
		</div>
	)
}
