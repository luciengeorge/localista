import {requireUser} from '@/utils/auth/auth.server'
import {
	channelKey,
	eventIdKey,
	skippedKey,
	templateSessionStorage,
	typeKey,
} from '@/utils/cookies/template.server'
import {redirectWithToast} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {getReferrerRoute} from '@/utils/web-http/web'
import {invariantResponse} from '@epic-web/invariant'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {Reference, TemplateType} from '~/prisma/client'
import type {Route} from './+types/$id'

export async function action({request, params}: Route.ActionArgs) {
	await requireUser(request)
	const {id: templateId} = params
	invariantResponse(templateId, 'Template ID is required', {status: 400})

	const template = await prisma.template.findUnique({
		where: {
			id: templateId,
		},
		select: {
			type: true,
			event: {
				select: {
					templates: {
						select: {
							id: true,
							reference: true,
						},
						where: {
							id: {
								not: templateId,
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(template, 'Template not found', {status: 404})

	const event = template.event
	const referencedTemplates = event
		? (event.templates
				.map(t => {
					if (t.reference === Reference.INVITATION_EMAIL) {
						return TemplateType.INVITATION
					}
					if (t.reference === Reference.FOLLOW_UP_EMAIL) {
						return TemplateType.FOLLOW_UP
					}
					return null
				})
				.filter(Boolean) as TemplateType[])
		: []

	if (template.type && referencedTemplates.includes(template.type)) {
		return redirectWithToast(safeRedirect(getReferrerRoute(request)), {
			status: 'error',
			title: 'Failed to delete template',
			description: 'The template is referenced by another template',
		})
	}

	const templateSession = await templateSessionStorage.getSession(
		request.headers.get('cookie'),
	)
	templateSession.unset(skippedKey)
	templateSession.unset(eventIdKey)
	templateSession.unset(channelKey)
	templateSession.unset(typeKey)

	const referrer = getReferrerRoute(request)
	await prisma.template
		.delete({
			where: {
				id: templateId,
			},
		})
		.catch(async () => {
			return await redirectWithToast(safeRedirect(referrer), {
				status: 'error',
				title: 'Failed to delete template',
				description: 'The template could not be deleted',
			})
		})
	return redirectWithToast(
		safeRedirect(referrer),
		{
			status: 'success',
			title: 'Template deleted',
			description: 'The template has been deleted successfully',
		},
		{
			headers: {
				'set-cookie':
					await templateSessionStorage.commitSession(templateSession),
			},
		},
	)
}
