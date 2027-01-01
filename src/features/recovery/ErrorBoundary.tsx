import { Component, type ReactNode } from 'react'
import { RecoveryScreen } from './RecoveryScreen.tsx'

/** Catches display errors, which would otherwise leave a blank app. */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null }

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) }
  }

  render() {
    if (this.state.error === null) return this.props.children
    return <RecoveryScreen title="Something went wrong" detail={this.state.error} />
  }
}
