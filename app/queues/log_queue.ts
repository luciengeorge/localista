import {Queue} from 'quirrel/vercel'

export default Queue('/queues/log', async (message: string) => {
	console.log(message)
})
