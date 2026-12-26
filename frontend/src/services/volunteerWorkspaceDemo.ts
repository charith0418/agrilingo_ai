// Isolated fictional workspace. Never use demo records as real farmer data.
export type RequestStatus = 'new' | 'accepted' | 'declined' | 'completed';
export type RequestKind = 'chat' | 'visit';
export type Topic = 'disease' | 'nutrition' | 'water' | 'pests';
export type DemoRequest = {
  id: string;
  kind: RequestKind;
  farmer: number;
  topic: Topic;
  status: RequestStatus;
  slot: 'today' | 'tomorrow' | 'nextDay';
};

export function createDemoRequests(): DemoRequest[] {
  return [
    { id: 'DEMO-CHAT-001', kind: 'chat', farmer: 1, topic: 'disease', status: 'new', slot: 'today' },
    { id: 'DEMO-CHAT-002', kind: 'chat', farmer: 2, topic: 'nutrition', status: 'new', slot: 'today' },
    { id: 'DEMO-CHAT-003', kind: 'chat', farmer: 3, topic: 'water', status: 'accepted', slot: 'today' },
    { id: 'DEMO-VISIT-001', kind: 'visit', farmer: 4, topic: 'pests', status: 'new', slot: 'tomorrow' },
    { id: 'DEMO-VISIT-002', kind: 'visit', farmer: 5, topic: 'disease', status: 'accepted', slot: 'nextDay' },
    { id: 'DEMO-VISIT-003', kind: 'visit', farmer: 6, topic: 'nutrition', status: 'completed', slot: 'today' },
  ];
}

export function changeDemoRequest(
  requests: readonly DemoRequest[],
  id: string,
  decision: 'accepted' | 'declined' | 'completed',
  available: boolean,
): DemoRequest[] {
  const request = requests.find(r => r.id === id);
  if (!request) throw new Error('Unknown sample request');
  if (decision === 'completed') {
    if (request.status !== 'accepted') throw new Error('Only accepted samples can be completed');
  } else {
    if (request.status !== 'new') throw new Error('Only new samples may receive a decision');
    if (decision === 'accepted' && request.kind === 'chat' && !available) {
      throw new Error('Turn on sample chat availability first');
    }
  }
  return requests.map(r => r.id === id ? { ...r, status: decision } : r);
}