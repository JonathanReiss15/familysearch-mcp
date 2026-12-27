import test from 'node:test';
import assert from 'node:assert/strict';
import { FamilySearchSessionClient, formatCardBirthDeath } from '../build/session-client.js';

test('formatCardBirthDeath formats birth and death dates and places', () => {
  const result = formatCardBirthDeath({
    birth: { details: { date: { localizedText: '1 January 1900' }, place: { localizedText: 'Springfield' } } },
    death: { details: { date: { localizedText: '2 February 1970' }, place: { localizedText: 'Shelbyville' } } },
  });
  assert.equal(result.birth, '1 January 1900 - Springfield');
  assert.equal(result.death, '2 February 1970 - Shelbyville');
});

test('getDescendants unwraps r9 { child: PersonSummary } entries and skips siblings', async () => {
  const client = new FamilySearchSessionClient({ cookies: 'fssessionid=test' });
  const mockFamily = {
    'TEST-ROOT': {
      parents: [
        {
          parent1: { id: 'TEST-P1', name: 'Parent One', lifespan: '1870–1940' },
          children: [
            { child: { id: 'TEST-ROOT', name: 'John Doe', lifespan: '1900–1970' } },
            { child: { id: 'TEST-SIB', name: 'Sibling Doe', lifespan: '1902–1975' } },
          ],
        },
      ],
      spouses: [
        {
          parent1: { id: 'TEST-ROOT', name: 'John Doe', lifespan: '1900–1970' },
          parent2: { id: 'TEST-SP', name: 'Jane Doe', lifespan: '1903–1980' },
          children: [
            { child: { id: 'TEST-CH1', name: 'Alice Doe', lifespan: '1925–2000' } },
          ],
        },
      ],
    },
    'TEST-CH1': {
      spouses: [
        {
          parent1: { id: 'TEST-CH1', name: 'Alice Doe', lifespan: '1925–2000' },
          children: [
            { id: 'TEST-GC1', name: 'Bob Doe', lifespan: '1950–2020' },
          ],
        },
      ],
    },
  };

  client.getPersonCard = async (id) => ({ id, name: 'John Doe', lifespan: '1900–1970' });
  client.getFamilyMembers = async (id) => mockFamily[id] || {};

  const lines = await client.getDescendants('TEST-ROOT', 2);
  assert.deepEqual(lines, [
    'Root: John Doe (1900) [TEST-ROOT]',
    'Child: Alice Doe (1925) [TEST-CH1]',
    '  Child: Bob Doe (1950) [TEST-GC1]',
  ]);
});
