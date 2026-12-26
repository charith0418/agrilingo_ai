// Test-only feedback. Real feedback must come from the authenticated farmer
// and be authorized against a completed request on the server.
import type { DemoRequest } from './volunteerWorkspaceDemo';

export type FeedbackKind = 'all' | 'chat' | 'visit';
export type StarValue = 1 | 2 | 3 | 4 | 5;
export type DemoFeedback = {
  requestId: string;
  stars: StarValue;
  comment: string;
  createdAt: string;
  source: 'seed' | 'simulation';
};

export function createDemoFeedback(requests: readonly DemoRequest[]): DemoFeedback[] {
  const example = requests.find(r => r.id === 'DEMO-VISIT-003' && r.status === 'completed');
  return example ? [{ requestId: example.id, stars: 4, comment: '', createdAt: new Date().toISOString(), source: 'seed' }] : [];
}

export function eligibleFeedback(
  requests: readonly DemoRequest[],
  reviews: readonly DemoFeedback[],
): DemoRequest[] {
  return requests.filter(r => r.status === 'completed' && !reviews.some(review => review.requestId === r.id));
}

export function addDemoFeedback(
  requests: readonly DemoRequest[],
  reviews: readonly DemoFeedback[],
  id: string,
  stars: number,
  comment: string,
): DemoFeedback[] {
  if (!eligibleFeedback(requests, reviews).some(r => r.id === id)) {
    throw new Error('Only a completed, unrated sample request is eligible.');
  }
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw new Error('Rating must be an integer from 1 to 5.');
  }
  const trimmed = comment.trim();
  if (trimmed.length > 500) throw new Error('Sample comment too long.');
  return [
    { requestId: id, stars: stars as StarValue, comment: trimmed, createdAt: new Date().toISOString(), source: 'simulation' },
    ...reviews,
  ];
}

export function filteredFeedback(
  requests: readonly DemoRequest[],
  reviews: readonly DemoFeedback[],
  kind: FeedbackKind,
): DemoFeedback[] {
  return reviews.filter(review => requests.some(r => r.id === review.requestId && r.status === 'completed' && (kind === 'all' || r.kind === kind)));
}

export function feedbackSummary(reviews: readonly DemoFeedback[]) {
  const count = reviews.length;
  const distribution = [5, 4, 3, 2, 1].map(stars => ({
    stars,
    count: reviews.filter(r => r.stars === stars).length,
  }));
  return {
    count,
    average: count ? reviews.reduce((sum, review) => sum + review.stars, 0) / count : null,
    distribution,
  };
}