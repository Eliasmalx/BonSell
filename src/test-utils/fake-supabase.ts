/**
 * A minimal stand-in for the Supabase client in screen tests. Every query on a
 * table resolves to the next result queued for it (or `{ data: null, error: null }`),
 * whatever filters were chained. Inserts and upserts are recorded for assertions.
 */
type Result = { data?: unknown; error?: unknown; count?: number | null };

const CHAIN = [
  'select',
  'eq',
  'neq',
  'in',
  'not',
  'gte',
  'lte',
  'textSearch',
  'order',
  'limit',
  'range',
  'update',
  'delete',
];

export function createFakeSupabase() {
  const queued = new Map<string, Result[]>();
  const inserts: { table: string; rows: unknown }[] = [];

  const next = (table: string): Result => queued.get(table)?.shift() ?? { data: null, error: null };

  const query = (table: string) => {
    let result: Promise<Result> | null = null;
    const settle = () => (result ??= Promise.resolve(next(table)));
    const builder: Record<string, unknown> = {
      insert: (rows: unknown) => {
        inserts.push({ table, rows });
        return builder;
      },
      upsert: (rows: unknown) => {
        inserts.push({ table, rows });
        return builder;
      },
      maybeSingle: () => settle(),
      single: () => settle(),
      then: (resolve: (value: Result) => unknown, reject?: (reason: unknown) => unknown) =>
        settle().then(resolve, reject),
    };
    for (const method of CHAIN) builder[method] = () => builder;
    return builder;
  };

  return {
    client: {
      from: (table: string) => query(table),
      // Public urls are predictable: https://cdn.test/<path>.
      storage: {
        from: () => ({
          getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${path}` } }),
        }),
      },
    },
    /** Queues the results the next queries on `table` resolve to, in order. */
    respond(table: string, ...results: Result[]) {
      queued.set(table, [...(queued.get(table) ?? []), ...results]);
    },
    inserts,
  };
}
