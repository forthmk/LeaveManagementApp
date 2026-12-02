import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { ModuleKey, PermissionAction, PermissionService } from './permission';

// Use on a route with: data: { module: 'holidays', action: 'View' }
export const permissionGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const permissions = inject(PermissionService);
  const router = inject(Router);
  const module = route.data['module'] as ModuleKey;
  const action = (route.data['action'] ?? 'View') as PermissionAction;

  return permissions.load().pipe(
    map(me => {
      if (!me) return router.createUrlTree(['/login']);
      if (permissions.can(module, action)) return true;
      const fallback = permissions.firstAllowedRoute();
      return router.createUrlTree([fallback === '/' + route.routeConfig?.path ? '/login' : fallback]);
    })
  );
};
