import { Injectable } from "@angular/core";
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
} from "@angular/common/http";
import { Observable, catchError } from "rxjs";
import { ToastrService } from "ngx-toastr";
import { NavigationExtras, Router } from "@angular/router";

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private router: Router, private toastr: ToastrService) {}

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error) {
          switch (error.status) {
            case 0:
              this.toastr.error(
                "No pudimos conectar con el servidor. Verifica que la API esté activa.",
                "Sin conexión"
              );
              break;
            case 400:
              if (error.error?.errors) {
                const modelStateErrors = [];
                for (const key in error.error.errors) {
                  if (error.error.errors[key]) {
                    modelStateErrors.push(error.error.errors[key]);
                  }
                }
                throw modelStateErrors.flat();
              } else {
                const msg =
                  typeof error.error === "string"
                    ? error.error
                    : "Revisa los datos enviados e intenta de nuevo.";
                this.toastr.error(msg, "Revisa tu solicitud");
              }
              break;
            case 401:
              this.toastr.error(
                typeof error.error === "string"
                  ? error.error
                  : "Inicia sesión para continuar.",
                "Acceso requerido"
              );
              break;
            case 404:
              this.router.navigateByUrl("/not-found");
              break;
            case 500:
              const navigationExtras: NavigationExtras = {
                state: { error: error.error },
              };
              this.router.navigateByUrl("/server-error", navigationExtras);
              break;
            default:
              this.toastr.error(
                "Algo inesperado ocurrió. Inténtalo de nuevo en un momento.",
                "Aviso"
              );
              break;
          }
        }
        throw error;
      })
    );
  }
}
