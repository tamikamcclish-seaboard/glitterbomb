import { Server } from 'socket.io';

// Initialized by index.ts once the HTTP server is created.
// eslint-disable-next-line import/no-mutable-exports
export let io!: Server;
export const adminSockets = new Set<string>();

export function setIo(server: Server): void {
  io = server;
}

export function getIo(): Server | null {
  return io ?? null;
}
