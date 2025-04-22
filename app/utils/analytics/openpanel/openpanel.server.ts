import {OpenPanel} from '@openpanel/web'

const clientId = process.env.OPENPANEL_CLIENT_ID
const clientSecret = process.env.OPENPANEL_SECRET
const environment = process.env.MODE ?? 'development'

export const opServer = new OpenPanel({
	clientId,
	clientSecret,
})

opServer.setGlobalProperties({environment})
