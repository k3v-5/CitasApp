import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ToastrModule } from "ngx-toastr";
import { NgxSpinnerModule } from "ngx-spinner";
import { FileUploadModule } from "ng2-file-upload";
import { TimeagoModule } from "ngx-timeago";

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
    TimeagoModule.forRoot(),
  ],
  exports: [
    ToastrModule,
    NgxSpinnerModule,
    FileUploadModule,
    TimeagoModule,
  ],
})
export class SharedModule {}
