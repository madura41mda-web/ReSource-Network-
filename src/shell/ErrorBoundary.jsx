import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      if (this.props.silent) return null;
      return (
        <div className="max-w-xl mx-auto mt-32 card p-8 text-center">
          <div className="font-display text-2xl mb-2">{this.props.label || 'This view'} hit a snag</div>
          <div className="text-sm text-bone-muted font-mono break-words">{String(this.state.error?.message || this.state.error)}</div>
          <button className="btn-pop px-5 py-2 mt-5 text-sm" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
