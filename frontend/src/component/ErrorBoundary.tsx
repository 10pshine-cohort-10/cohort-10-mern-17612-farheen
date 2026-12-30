import {Component, type ReactNode} from "react";

type Props = {children: ReactNode};

// a crash while drawing would leave a blank page; show what happened and a way back instead
// (React only supports this as a class)
class ErrorBoundary extends Component<Props, {failed: boolean}> {
    state = {failed: false};

    static getDerivedStateFromError() {
        return {failed: true};
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <main className="crash" role="alert">
                <h1 className="display">Something went wrong</h1>
                <p className="lead">The page ran into a problem. Your saved notes are safe. Reload to continue.</p>
                <button className="btn solid" type="button" onClick={() => window.location.reload()}>Reload</button>
            </main>
        );
    }
}
export default ErrorBoundary;
