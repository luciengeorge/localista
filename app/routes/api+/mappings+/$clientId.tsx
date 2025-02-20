import {invariantResponse} from '@epic-web/invariant'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {validatePostRequest} from '~/utils/forms.server'
import {unified} from '~/utils/unified.server'

export async function action({params, request}: ActionFunctionArgs) {
	invariantResponse(params.clientId, 'clientId should be defined');

	const formData = await validatePostRequest(request);
	console.log(Object.fromEntries([...formData.entries()]));
	return redirect('/settings/integrations');
}

