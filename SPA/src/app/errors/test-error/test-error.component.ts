import { HttpClient } from "@angular/common/http";
import { Component } from "@angular/core";
import { environment } from "src/environments/environment";

@Component({
  selector: "app-test-error",
  templateUrl: "./test-error.component.html",
  styleUrls: ["./test-error.component.css"],
})
export class TestErrorComponent {
  baseUrl = environment.apiUrl;
  validationErrors: string[] = [];
  lastStatus = "";

  constructor(private http: HttpClient) {}

  get400ValidationError(): void {
    this.lastStatus = "";
    this.validationErrors = [];
    this.http.post(this.baseUrl + "account/register", {}).subscribe({
      next: () => (this.lastStatus = "Solicitud procesada correctamente."),
      error: (error) => {
        if (Array.isArray(error)) {
          this.validationErrors = error;
          this.lastStatus = "Se recibieron errores de validación (400).";
        } else {
          this.lastStatus =
            error?.status === 0
              ? "No hay conexión con la API. Asegúrate de iniciar el backend."
              : `Respuesta HTTP ${error?.status ?? "desconocida"}.`;
        }
      },
    });
  }

  private runDiagnostic(path: string, label: string): void {
    this.validationErrors = [];
    this.lastStatus = "";
    this.http.get(this.baseUrl + path).subscribe({
      next: () => (this.lastStatus = `${label}: respuesta exitosa.`),
      error: (error) => {
        this.lastStatus =
          error?.status === 0
            ? `${label}: no hay conexión con la API (${this.baseUrl}).`
            : `${label}: código HTTP ${error?.status ?? "desconocido"}.`;
      },
    });
  }

  get400Error(): void {
    this.runDiagnostic("buggy/bad-request", "Prueba 400");
  }

  get401Error(): void {
    this.runDiagnostic("buggy/auth", "Prueba 401");
  }

  get404Error(): void {
    this.runDiagnostic("buggy/not-found", "Prueba 404");
  }

  get500Error(): void {
    this.runDiagnostic("buggy/server-error", "Prueba 500");
  }
}
