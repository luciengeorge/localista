import {Reference, Relativeness, TimeRelation} from '@prisma/client'
import {add, sub} from 'date-fns'
import {prisma} from './db.server'

export async function computeTaskDelay(templateId: string) {
	const template = await prisma.template.findUnique({
		where: {
			id: templateId,
		},
		select: {
			relativeness: true,
			days: true,
			timeRelation: true,
			reference: true,
			sendAt: true,
			event: {
				select: {
					id: true,
					startDate: true,
					endDate: true,
				},
			},
		},
	})

	if (!template || !template.event) {
		throw new Error('Template not found')
	}

	const {relativeness, days, timeRelation, reference} = template

	if (relativeness === Relativeness.NOW) {
		return undefined
	}

	if (relativeness === Relativeness.ON) {
		return template.sendAt
	}

	if (relativeness === Relativeness.IN) {
		if (reference === Reference.EVENT_START) {
			const {startDate} = template.event

			if (timeRelation === TimeRelation.BEFORE) {
				return sub(startDate, {days: days ?? 0})
			} else if (timeRelation === TimeRelation.AFTER) {
				return add(startDate, {days: days ?? 0})
			}
		}

		if (reference === Reference.EVENT_END) {
			const {endDate} = template.event

			if (timeRelation === TimeRelation.BEFORE) {
				return sub(endDate, {days: days ?? 0})
			} else if (timeRelation === TimeRelation.AFTER) {
				return add(endDate, {days: days ?? 0})
			}
		}
	}
}
