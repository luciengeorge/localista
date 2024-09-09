import {Queue} from 'quirrel/remix'

export default Queue('/queues/log', async (message: string) => {
	console.log(message)
})
