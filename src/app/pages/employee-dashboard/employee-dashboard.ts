import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { Request, RequestSummary } from '../../services/request';

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './employee-dashboard.html',
  styleUrl: './employee-dashboard.scss',
})
export class EmployeeDashboard implements OnInit {
  private fb = inject(FormBuilder);
  private requestService = inject(Request);

  // SIMULACIÓN: Usamos el ID del empleado "José Fernando" creado en el Seed del Backend
  currentUser = { id: 3, name: 'José Fernando Hernández', role: 'Analista' };

  myRequests: RequestSummary[] = [];
  calculatedHours: number = 0;

  // Formulario reactivo
  form = this.fb.group(
    {
      requestType: ['1', Validators.required], // 1 = Vacaciones (Default)
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      justification: ['', [Validators.required, Validators.minLength(10)]],
    },
    { validators: this.dateRangeValidator }
  );

  ngOnInit() {
    this.loadHistory();

    // Suscribirse a cambios en las fechas para calcular horas en tiempo real
    this.form.valueChanges.subscribe(() => this.calculateTotalHours());
  }

  loadHistory() {
    this.requestService.getMyHistory(this.currentUser.id).subscribe({
      next: (data) => (this.myRequests = data),
      error: () => Swal.fire('Error', 'No se pudo cargar el historial', 'error'),
    });
  }

  // Lógica para calcular horas automáticamente
  calculateTotalHours() {
    const startVal = this.form.get('startDate')?.value;
    const endVal = this.form.get('endDate')?.value;

    if (!startVal || !endVal) {
      this.calculatedHours = 0;
      return;
    }

    const start = new Date(startVal);
    const end = new Date(endVal);

    if (end <= start) {
      this.calculatedHours = 0;
      return;
    }

    // Diferencia en milisegundos
    const diffMs = end.getTime() - start.getTime();
    // Convertir a horas
    let hours = diffMs / (1000 * 60 * 60);

    // Regla de Negocio: Si pasa de 8 horas (un día laboral), ajustamos
    // Esto es simplificado. En un sistema real usarías una librería para días hábiles.
    // Aquí asumimos que si la diferencia es > 24h, son días completos de 8h.
    const days = Math.floor(hours / 24);
    if (days >= 1) {
      // Ejemplo: 2 días y medio = (2 * 8) + horas restantes
      // Por simplicidad para este MVP, si son días completos, multiplicamos por 8
      const remainingHours = hours % 24;
      const workHoursRemaining = remainingHours > 8 ? 8 : remainingHours;
      this.calculatedHours = days * 8 + workHoursRemaining;
    } else {
      // Si es el mismo día (ej: permiso de 2 horas), tomamos el valor real
      // pero topeado a 8 (no puedes trabajar 9 horas en un turno de 8)
      this.calculatedHours = hours > 8 ? 8 : hours;
    }

    // Redondear a 2 decimales
    this.calculatedHours = Math.round(this.calculatedHours * 100) / 100;
  }

  onSubmit() {
    if (this.form.invalid) return;

    Swal.fire({
      title: '¿Enviar Solicitud?',
      text: `Se solicitarán ${this.calculatedHours} horas.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, enviar a mi Jefe',
    }).then((result) => {
      if (result.isConfirmed) {
        this.sendRequest();
      }
    });
  }

  sendRequest() {
    const payload = {
      employeeId: this.currentUser.id,
      requestType: Number(this.form.get('requestType')?.value),
      startDate: this.form.get('startDate')?.value!,
      endDate: this.form.get('endDate')?.value!,
      totalHours: this.calculatedHours,
      justification: this.form.get('justification')?.value!,
    };

    this.requestService.createRequest(payload).subscribe({
      next: () => {
        Swal.fire('¡Enviado!', 'Tu jefe inmediato ha sido notificado.', 'success');
        this.form.reset({ requestType: '1' }); // Resetear formulario
        this.loadHistory(); // Recargar tabla
      },
      error: (err) => {
        Swal.fire('Error', 'Hubo un problema al enviar la solicitud.', 'error');
        console.error(err);
      },
    });
  }

  // Validador personalizado para asegurar que Fecha Fin > Fecha Inicio
  dateRangeValidator(group: AbstractControl): { [key: string]: any } | null {
    const start = group.get('startDate')?.value;
    const end = group.get('endDate')?.value;
    if (start && end && new Date(end) <= new Date(start)) {
      return { invalidDateRange: true };
    }
    return null;
  }

  // Helper para pintar los estados con colores
  getStatusColor(status: string): string {
    switch (status) {
      case 'Aprobado':
        return 'bg-green-100 text-green-800';
      case 'Rechazado':
        return 'bg-red-100 text-red-800';
      case 'PendienteJefe':
        return 'bg-yellow-100 text-yellow-800';
      case 'PendienteGerencia':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }
}
