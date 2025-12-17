import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Interfaces que coinciden con tus DTOs de .NET
export interface RequestDto {
  employeeId: number;
  requestType: number; // Enum ID
  startDate: string;
  endDate: string;
  totalHours: number;
  justification: string;
}

export interface RequestSummary {
  id: number;
  employeeName: string;
  requestType: string;
  startDate: string;
  status: string;
  totalHours: number;
}
@Injectable({
  providedIn: 'root',
})
export class Request {
  private http = inject(HttpClient);
  // Asegúrate de que este puerto sea el mismo que te sale en Swagger (7162)
  private apiUrl = 'https://localhost:7162/api/requests';

  // 1. Crear Solicitud
  createRequest(data: RequestDto): Observable<number> {
    return this.http.post<number>(this.apiUrl, data);
  }

  // 2. Obtener Historial (Empleado)
  getMyHistory(employeeId: number): Observable<RequestSummary[]> {
    return this.http.get<RequestSummary[]>(`${this.apiUrl}/history/${employeeId}`);
  }

  // 3. Obtener Pendientes (Jefe)
  getPendingApprovals(approverId: number): Observable<RequestSummary[]> {
    return this.http.get<RequestSummary[]>(`${this.apiUrl}/pending/${approverId}`);
  }

  // 4. Aprobar/Rechazar
  approveRequest(payload: {
    requestId: number;
    approverId: number;
    isApproved: boolean;
    comment: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/approve`, payload);
  }

  // 5. Obtener aprobados para RRHH
  getApprovedRequests(): Observable<RequestSummary[]> {
    return this.http.get<RequestSummary[]>(`${this.apiUrl}/approved`);
  }
}
