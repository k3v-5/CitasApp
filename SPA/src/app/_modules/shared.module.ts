import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ToastrModule } from "ngx-toastr";
import { NgxSpinnerModule } from "ngx-spinner";
import { FileUploadModule } from "ng2-file-upload";
import {
  TimeagoCustomFormatter,
  TimeagoFormatter,
  TimeagoIntl,
  TimeagoModule,
} from "ngx-timeago";

export class SpanishTimeagoIntl extends TimeagoIntl {
  override strings = {
    prefixAgo: "hace",
    prefixFromNow: "dentro de",
    suffixAgo: "",
    suffixFromNow: "",
    second: "un segundo",
    seconds: "%d segundos",
    minute: "un minuto",
    minutes: "%d minutos",
    hour: "una hora",
    hours: "%d horas",
    day: "un día",
    days: "%d días",
    week: "una semana",
    weeks: "%d semanas",
    month: "un mes",
    months: "%d meses",
    year: "un año",
    years: "%d años",
    wordSeparator: " ",
  };
}

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    ToastrModule.forRoot({
      timeOut: 6000,
      positionClass: "toast-bottom-right",
      preventDuplicates: true,
      progressBar: true,
    }),
    NgxSpinnerModule.forRoot({
      type: "square-jelly-box",
    }),
    FileUploadModule,
    TimeagoModule.forRoot({
      intl: { provide: TimeagoIntl, useClass: SpanishTimeagoIntl },
      formatter: { provide: TimeagoFormatter, useClass: TimeagoCustomFormatter },
    }),
  ],
  exports: [
    ToastrModule,
    NgxSpinnerModule,
    FileUploadModule,
    TimeagoModule,
  ],
})
export class SharedModule {}
