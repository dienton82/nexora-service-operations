import { Component } from 'react'
import type { PropsWithChildren } from 'react'
import { Feedback } from './feedback'

export class RouteErrorBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <section className="panel form-panel">
          <Feedback type="error">No se pudo cargar esta página.</Feedback>
          <button type="button" className="button button--secondary" onClick={() => window.location.reload()}>
            Recargar página
          </button>
        </section>
      )
    }
    return this.props.children
  }
}
