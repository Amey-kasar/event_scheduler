import { Component } from '@angular/core';
import { StudyPlannerComponent } from './study-planner/study-planner.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [StudyPlannerComponent],
  template: `<app-study-planner></app-study-planner>`
})
export class AppComponent {}
