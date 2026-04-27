import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAppContext } from '../context/AppContext';
import { getPrincipalHeader } from '../auth/principalCache';
import type { AppState, TallyPayload } from '../types';

export function useSocket(onTally?: (payload: TallyPayload) => void): void {
  const { dispatch, celebrationFired } = useAppContext();
  const onTallyRef = useRef(onTally);
  onTallyRef.current = onTally;

  useEffect(() => {
    const principalHeader = getPrincipalHeader();
    const socket: Socket = io(import.meta.env.VITE_API_URL || window.location.origin, {
      path: '/api/socket.io',
      transports: ['polling', 'websocket'],
      ...(principalHeader ? { extraHeaders: { 'x-ms-client-principal': principalHeader } } : {}),
    });

    socket.on('state:update', (state: AppState) => {
      dispatch({ type: 'SET_STATE', payload: state });
    });

    socket.on('winners:announced', () => {
      if (!celebrationFired) {
        dispatch({ type: 'SET_CELEBRATION_FIRED' });
      }
    });

    socket.on('tally:update', (payload: TallyPayload) => {
      onTallyRef.current?.(payload);
    });

    return () => { socket.disconnect(); };
  }, []); // intentionally no deps — socket lifecycle is mount/unmount only
}
