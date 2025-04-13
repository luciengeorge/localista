import {OpenPanel} from '@openpanel/web'

const clientId = window.ENV?.OPENPANEL_CLIENT_ID
const environment = window.ENV?.MODE ?? 'development'

export const op = new OpenPanel({
	clientId,
	trackScreenViews: true,
	trackOutgoingLinks: true,
	trackAttributes: true,
})

op.setGlobalProperties({environment})
