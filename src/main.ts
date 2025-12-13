import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Syncfusion license registration
import { registerLicense } from '@syncfusion/ej2-base';

// IMPORTANT: Insert your actual Syncfusion Community License key here
registerLicense('Ngo9BigBOggjHTQxAR8/V1JFaF5cXGRCf1FpRmJGdld5fUVHYVZUTXxaS00DNHVRdkdmWH1fcnVXQ2FcV0JyWEJWYEg=');

bootstrapApplication(AppComponent, appConfig)
  .catch(err => console.error(err));




