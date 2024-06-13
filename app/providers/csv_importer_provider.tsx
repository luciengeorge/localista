import {createContext, useContext, useReducer, type ReactNode} from 'react'
import {type z} from 'zod'
import {type ContactsSchema} from '~/components/dropzone'

type State = {
	rows: z.infer<typeof ContactsSchema>
	meta: Papa.ParseMeta | null
	errors: Array<Papa.ParseError>
	error: Error | null
	complete: boolean
	matches: {[key: string]: string | undefined}
}

type Action =
	| {
			type: 'SET_ROWS'
			payload: z.infer<typeof ContactsSchema>
	  }
	| {
			type: 'SET_COLUMNS'
			payload: Array<string>
	  }
	| {
			type: 'SET_META'
			payload: Papa.ParseMeta | null
	  }
	| {
			type: 'SET_ERRORS'
			payload: Array<Papa.ParseError>
	  }
	| {
			type: 'SET_ERROR'
			payload: Error | null
	  }
	| {
			type: 'SET_COMPLETE'
			payload: boolean
	  }
	| {
			type: 'SET_MATCHES'
			payload: {[key: string]: string | undefined}
	  }
	| {
			type: 'RESET'
	  }

type Context = {
	state: State
	dispatch: React.Dispatch<Action>
}

const initialState: State = {
	rows: [],
	errors: [],
	error: null,
	meta: null,
	complete: false,
	matches: {},
}
export const CsvImporterContext = createContext<Context | undefined>(undefined)

export function CsvImporterProvider({children}: {children: ReactNode}) {
	function reducer(state: State, action: Action) {
		switch (action.type) {
			case 'SET_ROWS':
				return {...state, rows: [...state.rows, ...action.payload]}
			case 'SET_META':
				return {...state, meta: action.payload}
			case 'SET_COLUMNS':
				return {...state, columns: action.payload}
			case 'SET_ERRORS':
				return {...state, errors: action.payload}
			case 'SET_ERROR':
				return {...state, error: action.payload}
			case 'SET_COMPLETE':
				return {...state, complete: action.payload}
			case 'SET_MATCHES':
				return {...state, matches: action.payload}
			case 'RESET':
				return initialState
			default:
				return state
		}
	}

	const [state, dispatch] = useReducer(reducer, initialState)
	const value = {state, dispatch}
	return (
		<CsvImporterContext.Provider value={value}>
			{children}
		</CsvImporterContext.Provider>
	)
}

export function useCsvImporter() {
	const context = useContext(CsvImporterContext)
	if (context === undefined) {
		throw new Error('useCsvImporter must be used within a CsvImporterProvider')
	}
	return context
}
