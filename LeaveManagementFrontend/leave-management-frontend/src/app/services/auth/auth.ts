import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { map, catchError, of } from 'rxjs';


export const Auth: CanActivateFn = () => {
  const router = inject(Router);
  const http = inject(HttpClient);

  return http.get('http://localhost:5000/api/employee/session', {
    withCredentials: true
  }).pipe(
    map((response: any) => {
      if (response.success) {
        return true; //  logged in - allow access
      }
      router.navigate(['/login']);
      return false;
    }),
    catchError(() => {
      router.navigate(['/login']); // 
      return of(false);
    })
  );
};