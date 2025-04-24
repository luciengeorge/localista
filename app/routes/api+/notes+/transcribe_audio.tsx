import {parseWithZod} from '@conform-to/zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getTranscript} from '~/utils/media/stt/helpers.server'
import {TranscribeAudioActionSchema} from '~/utils/media/stt/schemas'
import {getData} from '~/utils/web-http/response.server'
import type {Route} from './+types/transcribe_audio'
export async function action({request}: Route.ActionArgs) {
	try {
		await requireUser(request)
		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {
			schema: TranscribeAudioActionSchema,
		})

		if (submission.status !== 'success') {
			return getData({
				status: 'error',
				matches: [],
				result: submission.reply(),
			})
		}

		const {audioBase64, service, language} = submission.value
		const audioBuffer = Buffer.from(audioBase64.split(',')?.[1] ?? '', 'base64')

		const result = await getTranscript({
			audioBuffer,
			language,
			service,
		})

		const {transcript, audioQuality, paragraphs} = result
		if (!transcript) throw new Error('Generated transcription is empty')

		return await getData({
			status: 'success',
			result: submission.reply(),
			transcript,
			audioQuality,
			paragraphs,
		})
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			statusCode: 400,
			transcript: '',
			paragraphs: [],
			toast: {
				hidden: true,
			},
		})
	}
}
