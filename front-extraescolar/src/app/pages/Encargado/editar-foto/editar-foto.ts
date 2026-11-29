import { Location } from '@angular/common';
import { Component, ElementRef, OnDestroy, inject, viewChild } from '@angular/core';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';

@Component({
  imports: [EncargadoLayoutComponent],
  selector: 'app-editar-foto',
  styleUrl: './editar-foto.css',
  templateUrl: './editar-foto.html',
})
export class EditarFoto implements OnDestroy {
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly location = inject(Location);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private stream: MediaStream | null = null;

  fotoUrl: string | null = null;
  archivoFoto: Blob | null = null;
  camaraActiva = false;
  guardado = false;
  guardando = false;
  error = '';
  mensaje = '';

  onArchivoSeleccionado(event: Event): void {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    if (!archivo) return;

    this.detenerCamara();
    this.establecerFoto(archivo);
  }

  async abrirCamara(): Promise<void> {
    this.error = '';
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      this.video().nativeElement.srcObject = this.stream;
      this.camaraActiva = true;
    } catch {
      this.error = 'No se pudo acceder a la cámara. Revisa los permisos del navegador.';
    }
  }

  capturarFoto(): void {
    const video = this.video().nativeElement;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        this.detenerCamara();
        this.establecerFoto(blob);
      },
      'image/jpeg',
      0.9,
    );
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.archivoFoto || this.guardando) return;

    this.guardando = true;
    this.guardado = false;
    this.error = '';

    const lector = new FileReader();
    lector.onload = () => {
      this.auth
        .subirFoto(lector.result as string)
        .pipe(finalize(() => (this.guardando = false)))
        .subscribe({
          next: (respuesta) => {
            this.guardado = true;
            this.mensaje = respuesta.mensaje;
          },
          error: (error: unknown) => (this.error = this.api.mensaje(error)),
        });
    };
    lector.onerror = () => {
      this.guardando = false;
      this.error = 'No se pudo leer la imagen seleccionada.';
    };
    lector.readAsDataURL(this.archivoFoto);
  }

  regresar(): void {
    this.location.back();
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  ngOnDestroy(): void {
    this.detenerCamara();
    if (this.fotoUrl) URL.revokeObjectURL(this.fotoUrl);
  }

  private establecerFoto(foto: Blob): void {
    if (this.fotoUrl) URL.revokeObjectURL(this.fotoUrl);
    this.archivoFoto = foto;
    this.fotoUrl = URL.createObjectURL(foto);
    this.guardado = false;
    this.error = '';
    this.mensaje = '';
  }

  private detenerCamara(): void {
    this.stream?.getTracks().forEach((pista) => pista.stop());
    this.stream = null;
    this.camaraActiva = false;
  }
}
