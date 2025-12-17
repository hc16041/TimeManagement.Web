import { Routes } from '@angular/router';
import { EmployeeDashboard } from './pages/employee-dashboard/employee-dashboard';
import { ManagerDashboard } from './pages/manager-dashboard/manager-dashboard';
import { HrDashboard } from './pages/hr-dashboard/hr-dashboard';

export const routes: Routes = [
  { path: '', redirectTo: 'empleado', pathMatch: 'full' },
  { path: 'empleado', component: EmployeeDashboard },
  { path: 'jefe', component: ManagerDashboard },
  { path: 'rrhh', component: HrDashboard },
];
