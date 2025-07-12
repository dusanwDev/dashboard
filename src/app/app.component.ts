import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError, RouterOutlet } from '@angular/router';
import { HeaderComponent } from './header.component';
import { FooterComponent } from './footer.component';
import { NgIf } from '@angular/common';
import { SuperbaseService } from './services/superbase.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, NgIf],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'dashboard';
  loading = false;

  private static readonly AUTO_LOGOUT_TIME = 60 * 60 * 1000; // 1 hour in ms
  private activityEvents = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
  private logoutTimer: any;

  constructor(private router: Router, private superbaseService: SuperbaseService) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.loading = true;
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.loading = false;
      }
    });
  }

  ngOnInit() {
    this.startInactivityTimer();
    this.activityEvents.forEach(event =>
      window.addEventListener(event, this.resetTimer, true)
    );
    this.superbaseService.startCountdown(AppComponent.AUTO_LOGOUT_TIME);
  }

  ngOnDestroy() {
    this.clearInactivityTimer();
    this.activityEvents.forEach(event =>
      window.removeEventListener(event, this.resetTimer, true)
    );
    this.superbaseService.clearCountdown();
  }

  resetTimer = () => {
    this.clearInactivityTimer();
    this.startInactivityTimer();
    this.superbaseService.startCountdown(AppComponent.AUTO_LOGOUT_TIME);
  };

  startInactivityTimer() {
    this.logoutTimer = setTimeout(() => {
      this.handleAutoLogout();
    }, AppComponent.AUTO_LOGOUT_TIME);
  }

  clearInactivityTimer() {
    if (this.logoutTimer) {
      clearTimeout(this.logoutTimer);
      this.logoutTimer = null;
    }
  }

  async handleAutoLogout() {
    await this.superbaseService.logout();
    this.router.navigate(['/login']);
    // Optionally, show a snackbar: "You have been logged out due to inactivity."
  }
}
