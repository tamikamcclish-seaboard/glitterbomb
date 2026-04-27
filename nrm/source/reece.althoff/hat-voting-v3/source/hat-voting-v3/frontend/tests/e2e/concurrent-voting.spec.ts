import { test, expect } from '@playwright/test';
import { wipeAll, addParticipant, drawAllApi, openVotingApi } from './helpers';

const API = 'http://localhost:3001/api';

test.describe('Concurrent Voting (T48)', () => {
  test.beforeEach(async () => { await wipeAll(); });

  test('3 voters cast votes simultaneously - all 3 recorded', async () => {
    await addParticipant('DrawnPerson');
    await drawAllApi();
    await openVotingApi();

    const state = await fetch(API + '/state', {
      headers: { 'X-Dev-User': JSON.stringify({ name: 'DrawnPerson', userId: 'drawn-1' }) },
    }).then(r => r.json()) as { categories: { id: number }[] };
    const catId = state.categories[0]!.id;

    const voters = [
      { name: 'Voter1', userId: 'v1' },
      { name: 'Voter2', userId: 'v2' },
      { name: 'Voter3', userId: 'v3' },
    ];
    for (const v of voters) {
      await fetch(API + '/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-User': JSON.stringify(v) },
        body: JSON.stringify({ name: v.name }),
      });
    }

    const responses = await Promise.all(voters.map(v =>
      fetch(API + '/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-User': JSON.stringify(v) },
        body: JSON.stringify({ category_id: catId, voted_for_name: 'DrawnPerson' }),
      })
    ));

    expect(responses.map(r => r.status)).toEqual([201, 201, 201]);

    const finalState = await fetch(API + '/state', {
      headers: { 'X-Dev-User': JSON.stringify(voters[0]) },
    }).then(r => r.json()) as { votes: unknown[] };
    expect(finalState.votes).toHaveLength(3);

    const dup = await fetch(API + '/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Dev-User': JSON.stringify(voters[0]) },
      body: JSON.stringify({ category_id: catId, voted_for_name: 'DrawnPerson' }),
    });
    expect(dup.status).toBe(409);
  });
});
