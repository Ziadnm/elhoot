"use client"

import dynamic from "next/dynamic"
import { Component, type ReactNode } from "react"

const Game = dynamic(() => import("@/components/game"), {
  ssr: false,
  loading: () => (
    <div className="error-boundary">
      <h1>Loading…</h1>
      <p>Preparing the track.</p>
    </div>
  ),
})

class GameErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h1>Something went wrong</h1>
          <p>The game could not start. Reload the page to try again.</p>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  return (
    <GameErrorBoundary>
      <Game />
    </GameErrorBoundary>
  )
}
