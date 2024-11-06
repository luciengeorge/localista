import fs from 'fs'
import {schema} from '../app/utils/env.server.ts'

const content = fs.readFileSync('./../fly_config.txt', 'utf8')
const vars = content
	.split('\n')
	.slice(2, -5)
	.map(line => line.split(/\s+/)[0])

const diff = Object.keys(schema.shape).filter(key => !vars.includes(key))
if (diff.length > 0) {
	console.error('❌ Invalid environment variables:', diff)

	throw new Error('Invalid envirmonment variables')
}
