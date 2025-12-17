import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Request, RequestSummary } from '../../services/request';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-hr-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './hr-dashboard.html',
  styleUrl: './hr-dashboard.scss',
})
export class HrDashboard implements OnInit {
  private requestService = inject(Request);

  approvedRequests: RequestSummary[] = [];

  ngOnInit() {
    this.loadApproved();
  }

  loadApproved() {
    this.requestService.getApprovedRequests().subscribe({
      next: (data) => (this.approvedRequests = data),
      error: (err) => console.error(err),
    });
  }

  markAsProcessed(req: RequestSummary) {
    Swal.fire({
      title: '¿Procesar en Planilla?',
      text: `Se marcará que ${req.employeeName} tiene este permiso aplicado.`,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Sí, Procesar',
      confirmButtonColor: '#3B82F6',
    }).then((result) => {
      if (result.isConfirmed) {
        // Reusamos el endpoint de aprobación pero cambiamos el estado internamente
        // O idealmente creamos un comando nuevo "ProcessRequestCommand".
        // Por ahora, usaremos el mismo flujo de aprobación asumiendo que el "Aprobador" es RRHH

        // NOTA: Aquí deberíamos tener un usuario simulado de RRHH (ID 4 o similar)
        this.sendProcess(req.id);
      }
    });
  }

  sendProcess(requestId: number) {
    // Truco: Enviamos "Approved" true con un usuario de RRHH ficticio (ID 99)
    // Esto requeriría un pequeño ajuste en el Backend para pasar de Status 4 -> 6
    // O creamos un endpoint específico.

    // PROVISIONAL: Usaremos el endpoint de approve, pero el backend debe saber pasar a "Procesado".
    // (Te daré el ajuste del backend abajo para esto).
    const payload = {
      requestId: requestId,
      approverId: 99, // ID Ficticio de RRHH
      isApproved: true,
      comment: 'Procesado en nómina',
    };

    this.requestService.approveRequest(payload).subscribe({
      next: () => {
        Swal.fire('Listo', 'Solicitud archivada.', 'success');
        this.loadApproved();
      },
      error: () => Swal.fire('Error', 'No se pudo procesar', 'error'),
    });
  }
}
