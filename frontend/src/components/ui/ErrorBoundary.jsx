import { Component } from 'react'

/**
 * Catches render errors (including failed lazy chunks) in its subtree and shows `fallback`.
 * Error boundaries must be class components: React has no hook for getDerivedStateFromError.
 * Changing `resetKey` (e.g. the route path) clears the error so navigation recovers the UI.
 */
export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children
  }
}
