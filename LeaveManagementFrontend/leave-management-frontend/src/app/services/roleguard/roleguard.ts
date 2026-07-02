import { inject } from '@angular/core';
import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { map, catchError, of } from 'rxjs';

export const Roleguard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const http   = inject(HttpClient);

  const allowedRoles: string[] = route.data['roles'] ?? [];

  return http.get<any>('http://localhost:5000/api/employee/session', {
    withCredentials: true
  }).pipe(
    map((response) => {
      if (response.employee_UserName && allowedRoles.includes(response.employee_Role)) {
        return true;  // ← check employee_UserName instead of response.success
      }
      router.navigate(['/dashboard']);
      return false;
    }),
    catchError(() => {
      router.navigate(['/login']);
      return of(false);
    })
  );
};