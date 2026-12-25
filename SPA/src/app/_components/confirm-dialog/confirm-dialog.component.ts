import { CommonModule } from "@angular/common";
import { Component, EventEmitter, HostListener, Input, Output } from "@angular/core";

@Component({
  selector: "app-confirm-dialog",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./confirm-dialog.component.html",
  styleUrls: ["./confirm-dialog.component.css"],
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = "¿Estás seguro?";
  @Input() message = "Esta acción no se puede deshacer.";
  @Input() confirmText = "Confirmar";
  @Input() cancelText = "Cancelar";
  @Input() danger = true;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @HostListener("document:keydown.escape")
  onEscape() {
    if (this.open) this.cancelled.emit();
  }
}
