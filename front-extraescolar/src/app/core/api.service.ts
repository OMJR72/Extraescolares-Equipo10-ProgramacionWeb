import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/$/, '');
  private readonly timeoutMs = 20_000;

  get<T>(recurso: string, params?: Record<string, string | number>): Observable<T> {
    return this.http
      .get<T>(this.url(recurso), { params: this.params(params), withCredentials: true })
      .pipe(timeout(this.timeoutMs), catchError((error) => this.error(error)));
  }

  post<T>(recurso: string, cuerpo: unknown): Observable<T> {
    return this.http
      .post<T>(this.url(recurso), cuerpo, { withCredentials: true })
      .pipe(timeout(this.timeoutMs), catchError((error) => this.error(error)));
  }

  put<T>(recurso: string, cuerpo: unknown): Observable<T> {
    return this.http
      .put<T>(this.url(recurso), cuerpo, { withCredentials: true })
      .pipe(timeout(this.timeoutMs), catchError((error) => this.error(error)));
  }

  patch<T>(recurso: string, cuerpo: unknown): Observable<T> {
    return this.http
      .patch<T>(this.url(recurso), cuerpo, { withCredentials: true })
      .pipe(timeout(this.timeoutMs), catchError((error) => this.error(error)));
  }

  delete<T>(recurso: string, params?: Record<string, string | number>): Observable<T> {
    return this.http
      .delete<T>(this.url(recurso), { params: this.params(params), withCredentials: true })
      .pipe(timeout(this.timeoutMs), catchError((error) => this.error(error)));
  }

  mensaje(error: unknown): string {
    if (error instanceof TimeoutError) return 'El servidor tardó demasiado en responder. Inténtalo de nuevo.';
    const httpError = error as HttpErrorResponse;
    const cuerpo = httpError?.error as { error?: string; mensaje?: string } | string | undefined;
    if (typeof cuerpo === 'string') return cuerpo;
    if (cuerpo?.error) return cuerpo.error;
    if (cuerpo?.mensaje) return cuerpo.mensaje;
    if (httpError?.status === 0) return 'No fue posible conectar con el servidor.';
    return httpError?.message ?? 'Ocurrió un error inesperado.';
  }

  private url(recurso: string): string {
    return `${this.base}/api/${recurso.replace(/^\/+/, '')}`;
  }

  private params(valores?: Record<string, string | number>): HttpParams {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(valores ?? {})) {
      params = params.set(clave, valor);
    }
    return params;
  }

  private error(error: HttpErrorResponse): Observable<never> {
    return throwError(() => error);
  }
}
