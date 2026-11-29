import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { RolFront } from '../core/models';

export const soloRol = (rol: RolFront): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.esRol(rol) ? true : router.createUrlTree(['/login']);
};
