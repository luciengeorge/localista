import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import {schemaTask, AbortTaskRunError, logger} from '@trigger.dev/sdk/v3'
import { z } from "zod";
import { prisma } from '~/utils/db.server';
import {oauthConnectionState} from '~/utils/oauth_connection.server'
import { unified } from '~/utils/unified.server';

export const fetchCrmUserId = schemaTask({
	id: 'fetch-crm-user-id',
	schema: z.object({
		clientId: z.string(),
		userId: z.string(),
	}),
	queue: {
		concurrencyLimit: 1,
	},
	retry: {
		maxAttempts: 3,	
	},
	maxDuration: 10,
	init: async ({clientId, userId}) => {
		try {
			const oauthState = oauthConnectionState ? await oauthConnectionState(clientId) : {status: 'error'};

			if (oauthState.status === 'error')
				throw new Error('Oauth connection error');

			const localistaUser = await prisma.user.findUniqueOrThrow({
				where: {
					id: userId,
				},
				select: {
					hubspotUserId: true,
				},
			})

			if (localistaUser[`${oauthState.connection?.providerName}UserId`])
				throw new Error('User CRM id already found')

			return {status: 'success', connection: oauthState}
		} catch (error: Error | unknown) {
			if (error instanceof Error || error instanceof PrismaClientKnownRequestError) {
				return {status: 'error', message: error.message}
			}

			return {status: 'error'}
		}
	},
	run: async ({}, {init}) => {
		logger.log('init', init)
		if (init?.status === 'error') throw new AbortTaskRunError(init?.message ? init.message : 'run abort error')	
	},
	onSuccess: async () => {
		logger.log('success');
		// Here run when run fn is successfull
	}
})

