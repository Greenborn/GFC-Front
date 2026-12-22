import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';
import { ResponsiveService } from 'src/app/services/ui/responsive.service';
import { UiUtilsService } from 'src/app/services/ui/ui-utils.service';
import { Login } from '../../models/login.model';
import { AuthService } from '../../services/auth.service';
import { SSOAuthService } from '@greenborn/angular-greenborn-sso-front';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule],
  selector: 'app-login-view',
  templateUrl: './login-view.component.html',
  styleUrls: ['./login-view.component.scss'],
})
export class LoginViewComponent implements OnInit {

  @ViewChild('userInput') userInput: ElementRef<HTMLInputElement>
  @ViewChild('passInput') passInput: ElementRef<HTMLInputElement>
  private autofill = { username: false, password: false }
  public visibility: boolean = false;
  public loading: boolean;
  public credentialsOpen: boolean = true;
  public login: Login = {
    username: '',
    password: ''
  }

  constructor(
    private router: Router,
    private auth: AuthService,
    public responsiveService: ResponsiveService,
    private uiUtils: UiUtilsService,
    private ssoAuth: SSOAuthService
  ) { }

  ngOnInit() {}

  // El navegador puede autocompletar sin exponer todavía el valor a la página
  // (ni disparar "input") hasta que el usuario interactúa con ella.
  onAutofill(campo: 'username' | 'password', event: AnimationEvent) {
    // Angular antepone un prefijo al nombre de los keyframes del componente
    if (event.animationName.endsWith('autofill-on')) this.autofill[campo] = true
    if (event.animationName.endsWith('autofill-off')) this.autofill[campo] = false
  }

  get puedeIngresar(): boolean {
    return !this.loading
      && (!!this.login.username.trim() || this.autofill.username)
      && (!!this.login.password || this.autofill.password)
  }

  next() {
    // También cubre el envío con Enter y los envíos repetidos
    if (!this.puedeIngresar) return

    const credenciales: Login = {
      username: this.login.username || this.userInput.nativeElement.value,
      password: this.login.password || this.passInput.nativeElement.value
    }
    if (!credenciales.username.trim() || !credenciales.password) return

    this.loading = true
    this.auth.login(credenciales, (err) => {
      this.uiUtils.mostrarError({
        header: 'Inicio de sesión',
        message: this.mensajeDeError(err),
        buttons: [{ text: 'Ok', role: 'cancel' }]
      })
    }).then(r => {
      if (r == true) {
        this.login.username = ''
        this.login.password = ''
        this.autofill = { username: false, password: false }
      }
      this.loading = false
    })
  }

  private mensajeDeError(err: any): string {
    const status: number = err?.response?.status
    if (status === 401) return 'Usuario o contraseña incorrectos.'
    // El backend solo responde 403 cuando la contraseña es correcta
    if (status === 403) return 'Tu usuario está inhabilitado. Comunicate con un administrador.'
    if (status === 400) return 'Completá usuario y contraseña.'
    if (!navigator.onLine) return 'No hay conexión a internet. Revisá tu conexión e intentá nuevamente.'
    if (err?.isAxiosError && !err.response) return 'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente.'
    return 'El servidor tuvo un problema y no pudimos iniciar la sesión. Intentá nuevamente en unos minutos.'
  }

  loginWithGoogle(){
    this.ssoAuth.login();
  }


}
