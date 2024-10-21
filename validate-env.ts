import fs from 'fs'
import {init} from './app/utils/env.server.ts'

const herokuConfig = JSON.parse(fs.readFileSync('heroku_config.json', 'utf8'))
init(herokuConfig)
