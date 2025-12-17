import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Request, RequestSummary } from '../../services/request';
import Swal from 'sweetalert2';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-manager-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manager-dashboard.html',
  styleUrl: './manager-dashboard.scss',
})
export class ManagerDashboard implements OnInit {
  private requestService = inject(Request);
  private cd = inject(ChangeDetectorRef); // <--- 2. INYECTARLO AQUÍ
  // LISTA DE JEFES PARA SIMULAR (Basado en tu Seed de BD)
  approvers = [
    { id: 2, name: 'Emanuel Acevedo', role: 'Jefe Inmediato' },
    { id: 1, name: 'William Vasquez', role: 'Gerente de Tecnología' },
  ];

  // Usuario seleccionado actualmente (Por defecto Emanuel)
  selectedApproverId: number = 2;
  currentUser = this.approvers[0];

  pendingRequests: RequestSummary[] = [];

  // 1. NUEVA VARIABLE DE ESTADO
  isLoading: boolean = false;

  ngOnInit() {
    this.loadPending();
  }

  // 2. MODIFICAMOS EL CAMBIO DE USUARIO
  // Ahora recibimos el valor directamente del evento para asegurar inmediatez
  onApproverChange(newId: number) {
    // Convertir a número si viene como string
    const approverId = typeof newId === 'string' ? +newId : newId;

    this.selectedApproverId = approverId;

    const found = this.approvers.find((a) => a.id === approverId);
    if (found) {
      this.currentUser = found;
      // Forzar detección de cambios antes de cargar
      this.cd.detectChanges();
      // Cargar automáticamente las solicitudes pendientes del nuevo usuario
      this.loadPending();
    }
  }

  // 3. MODIFICAMOS LA CARGA DE DATOS CON SPINNER
  loadPending() {
    this.isLoading = true;

    // Forzamos detección aquí para mostrar el spinner inmediatamente
    this.cd.detectChanges();

    this.requestService.getPendingApprovals(this.selectedApproverId).subscribe({
      next: (data) => {
        console.log('Datos recibidos:', data); // Debug para ver si llegan
        this.pendingRequests = data;
        this.isLoading = false;

        // <--- 3. EL COD AZO MÁGICO:
        // Obliga a Angular a repintar la pantalla YA, sin esperar clics.
        this.cd.detectChanges();
      },
      error: (err) => {
        console.error('Error', err);
        this.isLoading = false;
        this.cd.detectChanges(); // También en error
      },
    });
  }

  processRequest(request: RequestSummary, isApproved: boolean) {
    const actionText = isApproved ? 'Aprobar' : 'Rechazar';

    Swal.fire({
      title: `¿${actionText} solicitud?`,
      text: `Empleado: ${request.employeeName} - ${request.totalHours} Horas`,
      input: 'text',
      inputPlaceholder: 'Comentario (Opcional)',
      showCancelButton: true,
      confirmButtonText: `Sí, ${actionText}`,
      confirmButtonColor: isApproved ? '#10B981' : '#EF4444',
    }).then((result) => {
      if (result.isConfirmed) {
        this.sendDecision(request.id, isApproved, result.value);
      }
    });
  }

  sendDecision(requestId: number, isApproved: boolean, comment: string) {
    const payload = {
      requestId: requestId,
      approverId: this.selectedApproverId, // Quien está firmando actualmente
      isApproved: isApproved,
      comment: comment || (isApproved ? 'Aprobado' : 'Rechazado'),
    };

    this.requestService.approveRequest(payload).subscribe({
      next: () => {
        Swal.fire('Procesado', 'Acción realizada con éxito', 'success');
        this.loadPending();
      },
      error: () => Swal.fire('Error', 'No se pudo procesar', 'error'),
    });
  }
}
