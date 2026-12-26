import { readMessage } from '../protocol';

describe('readMessage', () => {
  it.each([
    { type: 'ready' },
    { type: 'animal', id: 'fish-1' },
    { type: 'animal', id: null },
    { type: 'square', cell: [-2, 5] },
    { type: 'failed', reason: 'no WebGL' },
  ])('reads %j', (message) => {
    expect(readMessage(JSON.stringify(message))).toEqual(message);
  });

  it.each([
    'not json',
    '',
    'null',
    '42',
    '"ready"',
    '[]',
    '{}',
    '{"type":"dance"}',
    '{"type":"animal"}',
    '{"type":"animal","id":7}',
    '{"type":"square"}',
    '{"type":"square","cell":[1.5,0]}',
    '{"type":"square","cell":[1,2,3]}',
    '{"type":"square","cell":[1]}',
    '{"type":"square","cell":["1","2"]}',
    '{"type":"square","cell":"12"}',
  ])('gives null for %s', (text) => {
    expect(readMessage(text)).toBeNull();
  });
});
