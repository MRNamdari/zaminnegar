import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { auditContext, type AuditContext } from './audit-context';

/**
 * Runs every request inside an `AuditContext`, so the database can attribute what the request writes to the user it
 * acts for. It runs after the guards, i.e. once the caller is authenticated; routes without a session still carry
 * the client's address and the request id, but no user.
 */
@Injectable()
export class AuditContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userAgent = request.headers['user-agent'];
    const store: AuditContext = {
      userId: request.principal?.user.id ?? null,
      sessionId: request.principal?.sessionId ?? null,
      ip: request.ip ?? null,
      userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 500) : null,
      requestId: request.id !== undefined ? String(request.id) : null,
    };
    return new Observable((subscriber) =>
      auditContext.run(store, () => {
        const subscription = next.handle().subscribe(subscriber);
        return () => subscription.unsubscribe();
      }),
    );
  }
}
