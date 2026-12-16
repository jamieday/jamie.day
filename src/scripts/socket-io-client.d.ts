// The page loads socket.io's client from the server (`/socket.io/socket.io.js`),
// which defines a global `io`. These are the parts of its API the site uses.
interface ClientSocket {
  on(event: string, listener: (...args: any[]) => void): this;
  emit(event: string, ...args: any[]): this;
}

declare function io(): ClientSocket;
