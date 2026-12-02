import { HttpInterceptorFn } from '@angular/common/http';

// Sends the login cookie with every call to our API, so the backend
// knows who is asking (some services forgot withCredentials).
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.startsWith('http://localhost:5000/') && !req.withCredentials) {
    req = req.clone({ withCredentials: true });
  }
  return next(req);
};
