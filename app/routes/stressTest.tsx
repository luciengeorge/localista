import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {stressTestTask} from '~/tasks/stress_test_task'
import {requireAdmin} from '~/utils/auth.server'

import {Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {useIsPending} from '~/utils/misc'

export async function action({request}: ActionFunctionArgs) {
	await requireAdmin(request)
	const result = await stressTestTask.batchTrigger(
		Array(process.env.NODE_ENV === 'production' ? 1000 : 100)
			.fill(null)
			.map((_, index) => ({
				payload: {
					index,
				},
			})),
	)
	return data(
		{result},
		{
			headers: await createToastHeaders({
				status: 'success',
				title: 'Stress test',
				description: 'Stress test running',
			}),
		},
	)
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireAdmin(request)
	return {}
}

export default function StressTest() {
	const isPending = useIsPending()
	return (
		<Form method="POST">
			<Button type="submit" disabled={isPending}>
				Stress test
			</Button>
		</Form>
	)
}
