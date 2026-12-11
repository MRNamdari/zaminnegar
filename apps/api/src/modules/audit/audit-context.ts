import { AsyncLocalStorage } from 'node:async_hooks';
import type { DataSource } from 'typeorm';

/**
 * Who a database write is for. It travels with the request (`AuditContextInterceptor`) and is handed to the database
 * on every connection the request uses, where the triggers pick it up: `created_by` of new records, and the actor,
 * session and client of every `audit_logs` entry. Code that runs outside a request (migrations, the administrator
 * bootstrap) has no context, and its writes carry no actor.
 */
export interface AuditContext {
  readonly userId: string | null;
  readonly sessionId: string | null;
  readonly ip: string | null;
  readonly userAgent: string | null;
  readonly requestId: string | null;
}

export const auditContext = new AsyncLocalStorage<AuditContext>();

const SETTINGS = ['app.user_id', 'app.session_id', 'app.ip', 'app.user_agent', 'app.request_id'] as const;

const APPLY_SQL = `SELECT ${SETTINGS.map((name, index) => `set_config('${name}', $${index + 1}, false)`).join(', ')}`;
const DIRTY = Symbol('auditSettingsApplied');

type PooledConnection = {
  query: (sql: string, params?: unknown[]) => Promise<unknown>;
  [DIRTY]?: boolean;
};
type ConnectionDriver = {
  obtainMasterConnection: () => Promise<[PooledConnection, (error?: unknown) => void]>;
};

/**
 * Makes every connection TypeORM takes from the pool carry the settings of the current `AuditContext`, so that
 * writes made through a repository, a query builder or raw SQL are all attributed alike, in a transaction or not.
 * A connection that was used for a request and is next used outside one is cleared first, so nothing leaks from one
 * request into the next. Costs one extra query per connection taken inside a request.
 */
export function bindAuditContext(dataSource: DataSource): DataSource {
  const driver = dataSource.driver as unknown as ConnectionDriver;
  const obtain = driver.obtainMasterConnection.bind(driver);
  driver.obtainMasterConnection = async () => {
    const [connection, release] = await obtain();
    try {
      const context = auditContext.getStore();
      if (context) {
        await connection.query(APPLY_SQL, [
          context.userId ?? '',
          context.sessionId ?? '',
          context.ip ?? '',
          context.userAgent ?? '',
          context.requestId ?? '',
        ]);
        connection[DIRTY] = true;
      } else if (connection[DIRTY]) {
        await connection.query(APPLY_SQL, ['', '', '', '', '']);
        connection[DIRTY] = false;
      }
    } catch (error) {
      release(error);
      throw error;
    }
    return [connection, release];
  };
  return dataSource;
}
