import { getIo, adminSockets } from './socketState';
import { getAppState } from '../db/queries';

export function broadcastState(): void {
  const io = getIo();
  if (!io) return;
  io.emit('state:update', getAppState());
}

export function broadcastWinnersAnnounced(): void {
  const io = getIo();
  if (!io) return;
  io.emit('winners:announced', { winners_announced: true });
}

export function broadcastTally(tally: Record<string, Record<string, number>>, participation: { voted: number; eligible: number }): void {
  const io = getIo();
  if (!io) return;
  adminSockets.forEach(socketId => {
    io.to(socketId).emit('tally:update', { tally, participation });
  });
}
