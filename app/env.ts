import 'react-router'
declare module 'react-router' {
	// Your AppLoadContext used in v2
	interface AppLoadContext {
		cspNonce: string
		isBot: boolean
	}

	interface LoaderFunctionArgs {
		context: AppLoadContext
	}

	interface ActionFunctionArgs {
		context: AppLoadContext
	}
}

export {} // necessary for TS to treat this as a module
