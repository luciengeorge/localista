import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getReferrerRoute} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	const referrer = getReferrerRoute(request)
	return redirect(referrer)
})

export const action = defineAction(async ({request, params}) => {
	const {user} = await requireUser(request)
	const taskId = params.id
	const referrer = getReferrerRoute(request)
	invariantResponse(taskId, 'Task ID is required', {status: 400})
	const task = await prisma.task.findUnique({
		where: {id: taskId, userId: user.id},
		select: {id: true},
	})
	invariantResponse(task, 'Task not found', {status: 404})

	await prisma.task
		.delete({
			where: {id: taskId},
		})
		.catch(async () => {
			throw await redirectWithToast(referrer, {
				status: 'error',
				description: 'Failed to delete task',
			})
		})
	return {}
})
