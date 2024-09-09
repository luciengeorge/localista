import {createRemixRoute} from '@trigger.dev/remix'
import {serverOnly$} from 'vite-env-only/macros'
import {client} from '~/utils/trigger.server.ts'

// Remix will automatically strip files with side effects
// So you need to *export* your Job definitions like this:
// export * from '~/jobs/example.server'

export const {action} = serverOnly$(createRemixRoute(client))!
