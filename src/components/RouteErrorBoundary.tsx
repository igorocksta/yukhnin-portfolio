import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, ArrowLeft } from 'lucide-react';

interface RouteErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

export default class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  declare props: RouteErrorBoundaryProps;
  declare state: RouteErrorBoundaryState;
  declare setState: (
    state:
      | RouteErrorBoundaryState
      | ((prevState: RouteErrorBoundaryState) => RouteErrorBoundaryState)
  ) => void;

  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-32 text-white">
          <div className="max-w-md w-full rounded-2xl border border-white/[0.10] bg-white/[0.03] p-8 text-center backdrop-blur-lg">
            <p className="text-[10px] leading-[15px] font-light uppercase tracking-[0.14em] text-[#ff6900] font-sans mb-3">
              Page Update Available
            </p>
            <h1 className="text-2xl font-dm-sans font-bold tracking-tight text-white mb-3">
              Unable to load this view
            </h1>
            <p className="text-sm text-white/60 font-light leading-relaxed mb-7">
              A newer version of the site may have been published or the connection was interrupted. Reload the page to continue.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-11 rounded-full bg-[#ff6900] text-white text-sm font-medium hover:bg-[#ff7b1f] transition-colors cursor-pointer"
              >
                <RefreshCw size={15} />
                <span>Reload page</span>
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false })}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-11 rounded-full border border-white/[0.12] bg-white/[0.03] text-white/80 hover:text-white hover:bg-white/[0.08] text-sm font-light transition-colors"
              >
                <ArrowLeft size={15} />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
