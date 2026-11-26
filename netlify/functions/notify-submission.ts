import { notifySubmission } from '../../shared/notifySubmission.ts';

export default async (req: Request): Promise<Response> => {
  const payload: unknown = await req.json().catch(() => null);
  const result = await notifySubmission(req.headers.get('authorization') ?? undefined, payload);
  return Response.json(result.body, { status: result.status });
};

export const config = { path: '/api/notify-submission', method: 'POST' };
