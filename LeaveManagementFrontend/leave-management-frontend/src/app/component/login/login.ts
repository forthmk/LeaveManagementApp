import { Component, OnInit,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LoginService } from '../../services/login/login';
import { Router } from '@angular/router';
import { PermissionService } from '../../services/permission/permission';


@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  showPassword: boolean = false;
  errorMsg: string = '';
  successMsg: string = '';
  loading: boolean = false;
  isDarkMode: boolean = false;

  constructor(
    private loginService: LoginService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private permissions: PermissionService,
  ) {}

  ngOnInit() {
    const darkmode = localStorage.getItem('darkmode');
    if (darkmode === 'active') {
      this.isDarkMode = true;
      document.body.classList.add('darkmode');
    }
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    if (this.isDarkMode) {
      document.body.classList.add('darkmode');
      localStorage.setItem('darkmode', 'active');
    } else {
      document.body.classList.remove('darkmode');
      localStorage.setItem('darkmode', 'null');
    }
  }

  onLogin() {
    this.errorMsg = '';
    this.successMsg = '';
    this.loading = true;

    this.permissions.clear();
    this.loginService.login(this.username, this.password).subscribe({
      next: (response: any) => {
        this.loading = false;
        this.successMsg = 'Successfully Login!';
        this.cdr.detectChanges();
        // Load what this user may see, then open the first page they can use
        this.permissions.load(true).subscribe(() => {
          setTimeout(() => {
            this.router.navigate([this.permissions.firstAllowedRoute()]);
          }, 1000);
        });
      },
      error: (err: any) => {

         this.loading = false
          this.errorMsg = err?.error?.message ?? 'Invalid username or password!';
          this.cdr.detectChanges();   

          setTimeout(()=>{
            this.errorMsg = '';
            this.cdr.detectChanges();
          },2000)
      }
    });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }
}