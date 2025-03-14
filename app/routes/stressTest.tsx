import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {stressTestTask} from '~/tasks/stress_test_task'
import {requireAdmin} from '~/utils/auth/auth.server'

import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {z} from 'zod'
import {Field, Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {useIsPending} from '~/hooks/use-is-pending'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

const StressTestFormSchema = z.object({
	to: z.string().email(),
	count: z.number().int().min(1).max(500),
})

export async function action({request}: ActionFunctionArgs) {
	await requireAdmin(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: StressTestFormSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Stress test failed',
					description: 'Please try again',
				}),
			},
		)
	}
	const {count, to} = submission.value
	const result = await stressTestTask.batchTrigger(
		Array(count)
			.fill(null)
			.map((_, index) => ({
				payload: {
					index,
					to,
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
	const [form, fields] = useForm({
		id: 'stress-test-form',
		constraint: getZodConstraint(StressTestFormSchema),
		defaultValue: {
			count: 1,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: StressTestFormSchema})
		},
	})
	return (
		<Form {...getFormProps(form)} method="POST">
			<Field
				inputProps={{
					...getInputProps(fields.count, {type: 'number'}),
					min: 1,
					max: 500,
				}}
				labelProps={{
					children: 'Number of emails to send',
					htmlFor: fields.count.id,
				}}
			/>
			<Field
				inputProps={{
					...getInputProps(fields.to, {type: 'email'}),
				}}
				labelProps={{children: 'Email to send to', htmlFor: fields.to.id}}
			/>
			<Button type="submit" disabled={isPending}>
				Stress test
			</Button>
		</Form>
	)
}
