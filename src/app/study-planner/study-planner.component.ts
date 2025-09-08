import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ScheduleModule,
  DayService,
  WeekService,
  WorkWeekService,
  MonthService,
  AgendaService,
  TimelineViewsService,
  TimelineMonthService,
  DragAndDropService,
  ResizeService,
  EventSettingsModel,
  ActionEventArgs,
  PopupOpenEventArgs,
  View
} from '@syncfusion/ej2-angular-schedule';
import { setCulture, setCurrencyCode } from '@syncfusion/ej2-base';
import { CommonModule } from '@angular/common';
import { EventRenderedArgs } from '@syncfusion/ej2-angular-schedule';


setCulture('en');
setCurrencyCode('INR');

export interface StudyEvent {
  Id: number;
  Subject: string;
  StartTime: Date;
  EndTime: Date;
  Description?: string;
  IsAllDay?: boolean;
  RecurrenceRule?: string;
  CategoryColor?: string;
}

interface Task {
  text: string;
  done: boolean;
}

const STORAGE_KEY_EVENTS = 'studyPlannerEvents_v1';
const STORAGE_KEY_JOURNAL = 'studyPlannerJournal';
const STORAGE_KEY_TASKS = 'studyPlannerTasks';

@Component({
  selector: 'app-study-planner',
  standalone: true,
  imports: [ScheduleModule, FormsModule, CommonModule],
  providers: [
    DayService,
    WeekService,
    WorkWeekService,
    MonthService,
    AgendaService,
    TimelineViewsService,
    TimelineMonthService,
    DragAndDropService,
    ResizeService
  ],
  templateUrl: './study-planner.component.html',
  styleUrls: ['./study-planner.component.css']
})
export class StudyPlannerComponent implements OnInit {
  public currentView: View = 'Week';
  public selectedDate: Date = new Date();
  public timezone = 'Asia/Kolkata';

  private subjectColors: Record<string, string> = {
    'OS': '#009688',
    'SE&T': '#795548',
    'ADBMS': '#ff5722',
    'Cloud Computing': '#2196f3',
    'Revision': '#4caf50',
    'Lifestyle': '#9e9e9e'
  };

  private eventsSignal = signal<StudyEvent[]>([]);
  public eventSettings: EventSettingsModel = {
    dataSource: [],
    fields: {
      id: 'Id',
      subject: { name: 'Subject', title: 'Topic / Subject' },
      isAllDay: { name: 'IsAllDay' },
      startTime: { name: 'StartTime' },
      endTime: { name: 'EndTime' },
      description: { name: 'Description' },
      recurrenceRule: { name: 'RecurrenceRule' },
      
    }
  };
  public onEventRendered(args: EventRenderedArgs): void {
    const data = args.data as any;
    if (data.CategoryColor) {
      (args.element as HTMLElement).style.backgroundColor = data.CategoryColor;
    }
  }


  // Journal & tasks
  public journalText: string = '';
  public tasks: Task[] = [];
  public newTask: string = '';

  ngOnInit(): void {
    this.loadEvents();
    this.loadJournal();
    this.loadTasks();
    this.eventSettings = { ...this.eventSettings, dataSource: this.eventsSignal() };
  }

  private loadEvents(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_EVENTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.forEach((e: any) => {
          e.StartTime = new Date(e.StartTime);
          e.EndTime = new Date(e.EndTime);
        });
        this.eventsSignal.set(parsed);
      } else {
        const now = new Date();
        const sample: StudyEvent[] = [
          // ---- Lifestyle Blocks ----
          {
            Id: 1,
            Subject: 'Sleep',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 45),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 6, 45),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },
          {
            Id: 2,
            Subject: 'Bath',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },
          {
            Id: 3,
            Subject: 'Breakfast',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 30),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },
          {
            Id: 4,
            Subject: 'Dinner',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 30),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },
          {
            Id: 5,
            Subject: 'Gym',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 30),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 45),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },
          {
            Id: 6,
            Subject: 'Online Class',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 30),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },
          {
            Id: 7,
            Subject: 'Daily Review & Journal',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 45),
            RecurrenceRule: 'FREQ=DAILY',
            CategoryColor: this.subjectColors['Lifestyle']
          },

          // ---- Cloud Computing until Aug 30 ----
          {
            Id: 8,
            Subject: 'Cloud Computing – Industrial Training',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 15),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0),
            RecurrenceRule: 'FREQ=DAILY;UNTIL=20250830T235959Z',
            CategoryColor: this.subjectColors['Cloud Computing']
          },

          // ---- Regular Study Blocks ----
          {
            Id: 9,
            Subject: 'OS – Process Scheduling',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 0),
            RecurrenceRule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
            CategoryColor: this.subjectColors['OS']
          },
          {
            Id: 10,
            Subject: 'SE & Testing – Unit 1',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 30),
            RecurrenceRule: 'FREQ=WEEKLY;BYDAY=TU,TH',
            CategoryColor: this.subjectColors['SE & Testing']
          },
          {
            Id: 11,
            Subject: 'ADBMS – ER Modeling',
            StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0),
            EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 30),
            RecurrenceRule: 'FREQ=WEEKLY;BYDAY=SA,SU',
            CategoryColor: this.subjectColors['ADBMS']
          }
        ];

        // ---- Spaced Revisions (7d, 14d, 21d, monthly) ----
        const revisionStarts = [
          { subject: 'OS Revision', startHour: 14 },
          { subject: 'SE & Testing Revision', startHour: 16 },
          { subject: 'ADBMS Revision', startHour: 20 }
        ];
        let idCounter = 12;

        revisionStarts.forEach(r => {
          [7, 14, 21, 30].forEach(gap => {
            sample.push({
              Id: ++idCounter,
              Subject: r.subject,
              StartTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + gap, r.startHour, 0),
              EndTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + gap, r.startHour + 1, 0),
              CategoryColor: this.subjectColors['Revision']
            });
          });
        });

        this.eventsSignal.set(sample);
        this.saveEvents();
      }
    } catch {
      this.eventsSignal.set([]);
    }
  }


  private saveEvents(): void {
    localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(this.eventsSignal()));
  }

  public onActionBegin(args: ActionEventArgs): void {
    if (['eventCreate', 'eventChange', 'eventRemove'].includes(args.requestType!)) {
      setTimeout(() => {
        const ds = (this.eventSettings.dataSource as StudyEvent[]) ?? [];
        ds.forEach((e, idx) => { if (e.Id == null) e.Id = idx + 1; });
        this.eventsSignal.set([...ds]);
        this.saveEvents();
      }, 0);
    }
  }

  public onPopupOpen(args: PopupOpenEventArgs): void {
    if (args.type === 'Editor' && args.data) {
      const data = args.data as any;
      if (!data.CategoryColor && data.Subject) {
        const key = this.findSubjectKey(data.Subject as string);
        if (key) data.CategoryColor = this.subjectColors[key];
      }
    }
  }

  private findSubjectKey(text: string): string | null {
    const keys = Object.keys(this.subjectColors);
    const hit = keys.find(k => text.toLowerCase().includes(k.toLowerCase()));
    return hit ?? null;
  }
  public addQuickBlock(subject: string, hours = 1): void {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    const nextId = (this.eventsSignal().reduce((m, e) => Math.max(m, e.Id || 0), 0) || 0) + 1;

    const evt: StudyEvent = {
      Id: nextId,
      Subject: subject,
      StartTime: start,
      EndTime: end,
      CategoryColor: this.subjectColors[this.findSubjectKey(subject) || 'Revision'] || '#4caf50'
    };

    const updated = [...this.eventsSignal(), evt];

    // 🔑 Add spaced revisions for memory retention
    [7, 14, 21, 30].forEach((gap, idx) => {
      updated.push({
        Id: nextId + idx + 1,
        Subject: subject + ' – Revision',
        StartTime: new Date(start.getFullYear(), start.getMonth(), start.getDate() + gap, start.getHours(), start.getMinutes()),
        EndTime: new Date(start.getFullYear(), start.getMonth(), start.getDate() + gap, end.getHours(), end.getMinutes()),
        CategoryColor: this.subjectColors['Revision']
      });
    });

    this.eventsSignal.set(updated);
    this.eventSettings.dataSource = updated;
    this.saveEvents();
  }


  // Journal
  private loadJournal(): void {
    const saved = localStorage.getItem(STORAGE_KEY_JOURNAL);
    if (saved) this.journalText = saved;
  }

  public saveJournal(): void {
    localStorage.setItem(STORAGE_KEY_JOURNAL, this.journalText);
  }

  // Tasks
  private loadTasks(): void {
    const saved = localStorage.getItem(STORAGE_KEY_TASKS);
    if (saved) this.tasks = JSON.parse(saved);
  }

  public saveTasks(): void {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(this.tasks));
  }

  public addTask(): void {
    if (this.newTask.trim()) {
      this.tasks.push({ text: this.newTask.trim(), done: false });
      this.newTask = '';
      this.saveTasks();
    }
  }

  public toggleTask(task: Task): void {
    task.done = !task.done;
    this.saveTasks();
  }

  public removeTask(index: number): void {
    this.tasks.splice(index, 1);
    this.saveTasks();
  }
}
