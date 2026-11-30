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
    const cuerpo = httpError?.error as Record<string, unknown> | string | undefined;
    if (typeof cuerpo === 'string' && cuerpo.trim()) return cuerpo;
    if (cuerpo && typeof cuerpo === 'object') {
      for (const clave of ['error', 'mensaje', 'message', 'detalle', 'detail']) {
        const valor = cuerpo[clave];
        if (typeof valor === 'string' && valor.trim()) return valor;
      }
    }
    if (httpError?.status === 0) return 'No fue posible conectar con el servidor.';
    if (httpError?.status === 401) return 'Credenciales inválidas.';
    if (httpError?.status === 403) return 'Esta cuenta no tiene acceso con el rol seleccionado.';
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
