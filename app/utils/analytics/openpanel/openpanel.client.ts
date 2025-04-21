import {OpenPanel} from '@openpanel/web'

const clientId = window.ENV?.OPENPANEL_CLIENT_ID
const environment = window.ENV?.MODE ?? 'development'

const opClient = new OpenPanel({
	clientId,
	trackScreenViews: true,
	trackOutgoingLinks: true,
	trackAttributes: true,
})

opClient.setGlobalProperties({environment})

export {opClient}
