import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../roles.guard';
import { Role } from '../role.enum';
describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  function createMockContext(user: { role?: Role }): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  }

  it('denies access when user role is not in required roles (non-admin on admin endpoint)', () => {
    const ctx = createMockContext({ role: Role.EMPLOYEE });
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);

    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('allows access when user role is in required roles', () => {
    const ctx = createMockContext({ role: Role.ADMIN });
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies access when user has no role', () => {
    const ctx = createMockContext({});
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);

    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('allows access when no roles are required', () => {
    const ctx = createMockContext({ role: Role.EMPLOYEE });
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);

    expect(guard.canActivate(ctx)).toBe(true);
  });
});
