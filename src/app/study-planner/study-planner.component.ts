import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  ScheduleModule,
  DayService,
  WeekService,
  WorkWeekService,
  MonthService,
  TimelineViewsService,
  TimelineMonthService,
  EventSettingsModel,
  DragAndDropService,
  ResizeService
} from '@syncfusion/ej2-angular-schedule';

import { DialogModule } from '@syncfusion/ej2-angular-popups';
import { CircularGaugeModule } from '@syncfusion/ej2-angular-circulargauge';
import {
  ChartModule,
  ColumnSeriesService,
  CategoryService,
  LegendService,
  TooltipService,
  DataLabelService
} from '@syncfusion/ej2-angular-charts';
import { HeatMapModule } from '@syncfusion/ej2-angular-heatmap';
import { provideAnimations } from '@angular/platform-browser/animations';
import { trigger, transition, style, animate } from '@angular/animations';

type PlannerEvent = {
  Id: number;
  Subject: string;
  StartTime: string;
  EndTime: string;
  Completed?: boolean;
  Description?: string;
};

@Component({
  selector: 'app-study-planner',
  standalone: true,
 
  imports: [
    CommonModule,
    FormsModule,
    ScheduleModule,
    DialogModule,
    CircularGaugeModule,
    ChartModule,
    HeatMapModule
  ],
  providers: [
    DayService,
    WeekService,
    WorkWeekService,
    MonthService,
    TimelineViewsService,
    TimelineMonthService,
    DragAndDropService,
    ResizeService,
    ColumnSeriesService,
    CategoryService,
    LegendService,
    TooltipService,
    DataLabelService,
    provideAnimations(),
  ],
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(6px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition('* => *', [
        style({ opacity: 0, transform: 'translateY(6px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  templateUrl: './study-planner.component.html',
  styleUrls: ['./study-planner.component.css']
})
export class StudyPlannerComponent implements OnInit {

  /* --------------------- STATE --------------------- */

  public currentView: any = 'Week';
  public selectedDate = new Date();
  public timezone = 'Asia/Kolkata';
  public scheduleHeight = '750px';
  public startHour = '05:00';
  public endHour = '24:00';
  public eventSettings: EventSettingsModel = { dataSource: [] };

  public activeView: 'calendar' | 'journal' | 'todo' | 'progress' = 'calendar';

  public journalText = '';
  public tasks: { text: string; done: boolean }[] = [];
  public newTask = '';

  public dailyProgress = 0;
  public tempProgress = 50;
  public showEvaluationDialog = false;
  public weeklyData: { day: string; done: number }[] = [];
  public primaryXAxis = { valueType: 'Category' };
  public weeklyTitle = 'Weekly Productivity';
  public bestDay = '';
  public worstDay = '';
  public weeklyAverage = 0;

  public subjects: string[] = [];
  public selectedSubject = '__all__';
  public selectedMonthInput = '';
  public heatmapMonthLabel = '';
  public subjectHeatmapData: number[][] = [];
  public heatmapXAxis = { isInversed: true, labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] };
  public heatmapYAxis = { labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6'] };
  public heatmapPalette = {
    palette: [
      { color: '#e6f7f6' },
      { color: '#66c2a4' },
      { color: '#0ea5a0' }
    ]
  };
  public heatmapHeight = '230px';
  public heatmapData: any[] = [];

  public targetMinutesPerDay = 600;  // 8 hours
  public filterOnlyCompleted = false;

  private eventsKey = 'planner_events';

  /* -------- Countdown for Daily Evaluation Dialog -------- */
  public dialogCountdown = 180;   // 3 minutes
  private countdownInterval: any;

  public quotes = [
    { text: "Do something today that your future self will thank you for.", author: "Unknown" },
    { text: "Success is the sum of small efforts repeated daily.", author: "R. Collier" },
    { text: "Discipline is choosing what you want most over what you want now.", author: "Abraham Lincoln" },
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Focus on improvement, not perfection.", author: "Unknown" }
  ];

  public currentQuote = "";
  public currentAuthor = "";
  public quoteAnimationState = false;



  /* --------------------- INIT --------------------- */

  ngOnInit(): void {
    this.loadJournal();
    this.loadTasks();
    this.loadEventsFromStorageToCalendar();
    this.startQuoteRotation();
    this.updateSubjectsList();
    this.onMonthChange();
    this.loadProgress();
    this.computeWeeklyDataFromEvents();

    /* ---- Daily Evaluation Timer Trigger ---- */
    setInterval(() => {
      const now = new Date();

      // Show dialog at 11:55 PM
      if (now.getHours() === 23 && now.getMinutes() === 55) {
        this.tempProgress = this.dailyProgress || 50;
        this.showEvaluationDialog = true;
        this.startCountdown();
      }

      // Failsafe close at 11:58 PM
      if (now.getHours() === 23 && now.getMinutes() === 58) {
        this.closeDialog();
      }
    }, 60000);
  }

  /* --------------------- COUNTDOWN LOGIC --------------------- */

  startCountdown() {
    this.dialogCountdown = 180;

    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }

    this.countdownInterval = setInterval(() => {
      this.dialogCountdown--;

      if (this.dialogCountdown <= 0) {
        this.closeDialog();
      }
    }, 1000);
  }

  closeDialog() {
    this.showEvaluationDialog = false;

    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  /* --------------------- VIEW CONTROL --------------------- */

  setView(v: 'calendar' | 'journal' | 'todo' | 'progress') {
    this.activeView = v;
    if (v === 'progress') {
      this.computeWeeklyInsights();
      this.updateSubjectHeatmap();
      this.computeWeeklyDataFromEvents();
    }
  }

  /* --------------------- JOURNAL --------------------- */

  appendTag(tag: string) {
    this.journalText = (this.journalText || '') + ` #${tag}`;
  }

  clearJournal() {
    this.journalText = '';
  }

  onDateChange(ev: Event) {
    const input = ev.target as HTMLInputElement;
    if (input && input.valueAsDate) {
      this.selectedDate = input.valueAsDate;
    }
  }

  loadJournal() {
    const saved = localStorage.getItem('planner_journal');
    if (saved) this.journalText = saved;
  }

  saveJournal() {
    localStorage.setItem('planner_journal', this.journalText);
  }

  /* --------------------- TO-DO --------------------- */

  loadTasks() {
    const saved = localStorage.getItem('planner_tasks');
    if (saved) {
      try { this.tasks = JSON.parse(saved); } catch { this.tasks = []; }
    }
  }

  saveTasks() {
    localStorage.setItem('planner_tasks', JSON.stringify(this.tasks));
  }

  addTask() {
    if (!this.newTask?.trim()) return;
    this.tasks.push({ text: this.newTask.trim(), done: false });
    this.newTask = '';
    this.saveTasks();
  }

  removeTask(i: number) {
    this.tasks.splice(i, 1);
    this.saveTasks();
  }

  /* --------------------- EVENTS STORAGE --------------------- */

  private loadEventsRaw(): PlannerEvent[] {
    const raw = localStorage.getItem(this.eventsKey);
    if (!raw) return [];
    try { return JSON.parse(raw) as PlannerEvent[]; } catch { return []; }
  }

  private saveEventsRaw(arr: PlannerEvent[]) {
    localStorage.setItem(this.eventsKey, JSON.stringify(arr));

    this.eventSettings = {
      dataSource: arr.map(e => ({
        ...e,
        StartTime: new Date(e.StartTime),
        EndTime: new Date(e.EndTime)
      }))
    };

    this.updateSubjectsList();
    this.updateSubjectHeatmap();
    this.computeWeeklyDataFromEvents();
    this.computeWeeklyInsights();
  }

  private loadEventsFromStorageToCalendar() {
    const arr = this.loadEventsRaw();
    this.eventSettings = {
      dataSource: arr.map(e => ({
        ...e,
        StartTime: new Date(e.StartTime),
        EndTime: new Date(e.EndTime)
      }))
    };
  }

  public onActionBegin(args: any) {

    if (args.requestType === 'eventCreate') {

      const createdEvent = args.data[0];

      const completedCheckbox = document.querySelector('#Completed') as HTMLInputElement;

      createdEvent.Completed = completedCheckbox?.checked ?? false;

    }

    if (args.requestType === 'eventChange') {

      const updatedEvent = args.data;

      const completedCheckbox = document.querySelector('#Completed') as HTMLInputElement;

      updatedEvent.Completed = completedCheckbox?.checked ?? false;

    }

    // After setting Completed, save everything back to storage
    if (['eventCreate', 'eventChange', 'eventRemove'].includes(args.requestType)) {
      setTimeout(() => {
        const ds = this.eventSettings.dataSource as any[];

        const out: PlannerEvent[] = ds.map((e: any, idx: number) => ({
          Id: e.Id ?? (idx + 1),
          Subject: e.Subject,
          StartTime: e.StartTime.toISOString(),
          EndTime: e.EndTime.toISOString(),
          Completed: !!e.Completed,
          Description: e.Description ?? ''
        }));

        this.saveEventsRaw(out);
      }, 0);
    }
  }


  public onEventRendered(args: any) {
    const data = args.data as any;
    if (data.Completed) {
      (args.element as HTMLElement).style.opacity = '0.85';
      (args.element as HTMLElement).style.borderLeft = '6px solid #10b981';
    }
  }

  /* --------------------- PROGRESS ANALYTICS --------------------- */

  loadProgress() {
    const savedDay = localStorage.getItem('planner_progress_today');
    this.dailyProgress = savedDay ? Number(savedDay) : 0;

    const week = localStorage.getItem('planner_progress_week');
    if (week) {
      try { this.weeklyData = JSON.parse(week); } catch { this.weeklyData = []; }
    }
  }

  saveDailyProgress() {
    this.dailyProgress = this.tempProgress;
    localStorage.setItem('planner_progress_today', String(this.dailyProgress));
    this.closeDialog();
    this.computeWeeklyInsights();
    this.computeWeeklyDataFromEvents();
  }

  computeWeeklyInsights() {
    if (!this.weeklyData?.length) return;
    const maxEntry = this.weeklyData.reduce((a, b) => a.done > b.done ? a : b);
    const minEntry = this.weeklyData.reduce((a, b) => a.done < b.done ? a : b);
    this.bestDay = maxEntry.day;
    this.worstDay = minEntry.day;
    this.weeklyAverage = Math.round(
      this.weeklyData.reduce((s, x) => s + x.done, 0) / this.weeklyData.length
    );
  }

  computeWeeklyDataFromEvents() {
    const events = this.loadEventsRaw();

    const sums = [0, 0, 0, 0, 0, 0, 0]; // Sun–Sat

    events.forEach(ev => {
      if (!ev.Completed) return; // ⬅️ NEW: Only count completed events

      const st = new Date(ev.StartTime);
      const en = new Date(ev.EndTime);

      const minutes = Math.max(1, Math.round((en.getTime() - st.getTime()) / 60000));
      const day = st.getDay();

      sums[day] += minutes;
    });

    const labels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

    this.weeklyData = labels.map((lab, idx) => ({
      day: lab,
      done: Math.min(100, Math.round((sums[idx] / this.targetMinutesPerDay) * 100))
    }));

    this.computeWeeklyInsights();
  }

  /* --------------------- HEATMAP --------------------- */

  updateSubjectsList() {
    const ev = this.loadEventsRaw();
    const set = new Set<string>(ev.map(e => e.Subject || 'Unspecified'));
    this.subjects = Array.from(set).filter(s => !!s).sort();

    if (!this.selectedMonthInput) {
      const m = new Date();
      this.selectedMonthInput = `${m.getFullYear()}-${String(m.getMonth()+1).padStart(2,'0')}`;
    }
  }

  onMonthChange() {
    if (!this.selectedMonthInput) return;

    const [y, m] = this.selectedMonthInput.split('-').map(Number);
    const monthName = new Date(y, m - 1, 1).toLocaleString(undefined, {
      month: 'long',
      year: 'numeric'
    });

    this.heatmapMonthLabel = monthName;
    this.updateSubjectHeatmap();
  }

  onOnlyCompletedChange(ev: Event) {
    const input = ev.target as HTMLInputElement;
    this.filterOnlyCompleted = !!input.checked;
    this.updateSubjectHeatmap();
    this.computeWeeklyDataFromEvents();
  }

  updateSubjectHeatmap() {
    const weeks = 6;
    const daysPerWeek = 7;

    // Initialize empty 6x7 matrix
    const matrix: number[][] = Array.from({ length: weeks }, () =>
      Array(daysPerWeek).fill(0)
    );

    if (!this.selectedMonthInput) {
      const now = new Date();
      this.selectedMonthInput = `${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, "0")}`;
    }

    const [yStr, mStr] = this.selectedMonthInput.split("-");
    const year = Number(yStr);
    const month = Number(mStr) - 1;

    // First day of month and its weekday (Mon–Sun → 0–6)
    const firstOfMonth = new Date(year, month, 1);
    const firstWeekday = (firstOfMonth.getDay() + 6) % 7;

    const events = this.loadEventsRaw();

    // 🔥 NEW: Filter only completed events
    const filtered = events.filter(ev => {
      const st = new Date(ev.StartTime);
      const subjectMatch =
        this.selectedSubject === "__all__" || ev.Subject === this.selectedSubject;

      const monthMatch =
        st.getFullYear() === year && st.getMonth() === month;

      if (!ev.Completed) return false; // ⬅️ Only completed events count

      return subjectMatch && monthMatch;
    });

    // Distribute completed event minutes into matrix
    filtered.forEach(ev => {
      const start = new Date(ev.StartTime);
      const end = new Date(ev.EndTime);
      const minutes = Math.max(
        1,
        Math.round((end.getTime() - start.getTime()) / 60000)
      );

      const dayOfMonth = start.getDate();
      const position = dayOfMonth + firstWeekday - 1;

      const row = Math.floor(position / 7);
      const col = position % 7;

      if (row >= 0 && row < weeks && col >= 0 && col < daysPerWeek) {
        matrix[row][col] += minutes;
      }
    });

    // Convert minutes → % productivity of the day
    this.subjectHeatmapData = matrix.map(row =>
      row.map(val =>
        Math.min(100, Math.round((val / this.targetMinutesPerDay) * 100))
      )
    );

    this.heatmapData = this.subjectHeatmapData;

    // Update label like "January 2025"
    this.heatmapMonthLabel = new Date(
      year,
      month,
      1
    ).toLocaleString(undefined, { month: "long", year: "numeric" });
  }


  markAllVisibleCompleted() {
    const arr = this.loadEventsRaw();
    if (!this.selectedMonthInput) return;

    const [yStr, mStr] = this.selectedMonthInput.split('-');
    const year = Number(yStr);
    const month = Number(mStr) - 1;

    let changed = false;

    const updated = arr.map(ev => {
      const st = new Date(ev.StartTime);

      const subjectMatch =
        this.selectedSubject === '__all__' || ev.Subject === this.selectedSubject;

      if (subjectMatch && st.getFullYear() === year && st.getMonth() === month) {
        changed = true;
        return { ...ev, Completed: true };
      }
      return ev;
    });

    if (changed) {
      this.saveEventsRaw(updated);
      this.loadEventsFromStorageToCalendar();
    }
  }
  public onPopupOpen(args: any) {

    if (args.type === 'Editor') {

      const form = args.element.querySelector('.e-schedule-form');

      if (form && !form.querySelector('#completed-field')) {

        const row = document.createElement('div');
        row.classList.add('e-row');

        row.innerHTML = `
          <div id="completed-field" class="e-col-12" style="margin-top:10px;">
            <input type="checkbox" id="Completed" />
            <label for="Completed"> Mark as Completed </label>
          </div>
        `;

        form.appendChild(row);
      }

      // Load saved value
      const chk = args.element.querySelector('#Completed') as HTMLInputElement;
      chk.checked = !!args.data.Completed;
    }
  }
  startQuoteRotation() {
    this.showNewQuote();

    setInterval(() => {
      this.showNewQuote();
    }, 7000); // new quote every 7 seconds
  }

  showNewQuote() {
    const randomIndex = Math.floor(Math.random() * this.quotes.length);
    const q = this.quotes[randomIndex];

    this.currentQuote = q.text;
    this.currentAuthor = q.author;

    this.quoteAnimationState = !this.quoteAnimationState; // trigger animation
  }

}


