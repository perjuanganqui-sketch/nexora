import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionsGuard } from "./permissions.guard";

function createContext(permissions: string[]): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { permissions } })
    })
  } as unknown as ExecutionContext;
}

describe("PermissionsGuard", () => {
  it("allows a user with all required permissions", () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(["users.read", "users.manage"])
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(guard.canActivate(createContext(["users.read", "users.manage"]))).toBe(true);
  });

  it("rejects a user missing a required permission", () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(["users.manage"])
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(() => guard.canActivate(createContext(["users.read"]))).toThrow(ForbiddenException);
  });
});
