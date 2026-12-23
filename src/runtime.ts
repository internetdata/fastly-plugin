type Listener = (event: { type: 'abort' }) => void;

/** As much of `AbortSignal` as the client and its cache use. */
class Signal {
    aborted = false;
    reason: unknown = undefined;
    private readonly listeners = new Set<Listener>();

    addEventListener(_type: 'abort', listener: Listener): void {
        this.listeners.add(listener);
    }

    removeEventListener(_type: 'abort', listener: Listener): void {
        this.listeners.delete(listener);
    }

    throwIfAborted(): void {
        if (this.aborted) {
            throw this.reason;
        }
    }

    abort(reason: unknown): void {
        if (!this.aborted) {
            this.aborted = true;
            this.reason = reason;
            this.listeners.forEach((listener) => listener({ type: 'abort' }));
        }
    }
}

class Controller {
    readonly signal = new Signal();

    abort(reason: unknown = new Error('This operation was aborted')): void {
        this.signal.abort(reason);
    }
}

/**
 * Fastly's runtime has no `AbortController`, and the client makes one for each call, to stop a call that runs past
 * `TIMEOUT_MS`. It races the call against a timer too, so with this one, which can't stop a call already sent, the
 * visitor still waits no longer than that.
 */
const runtime = globalThis as { AbortController?: unknown };
runtime.AbortController ??= Controller;
