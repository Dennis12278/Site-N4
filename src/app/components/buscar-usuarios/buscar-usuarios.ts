import { Component, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { SidebarComponent } from '../sidebar/sidebar';
import { ApiService } from '../../services/api.service';

interface UsuarioBusca {
  id: number;
  nome: string;
  avatar: string | null;
}

@Component({
  selector: 'app-buscar-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SidebarComponent
  ],
  templateUrl: './buscar-usuarios.html',
  styleUrl: './buscar-usuarios.css'
})
export class BuscarUsuarios implements OnDestroy {

  texto = '';

  resultados: UsuarioBusca[] = [];

  carregando = false;

  // vira true depois da primeira busca, para mostrar "nenhum resultado"
  buscou = false;

  private digitacao = new Subject<string>();

  private inscricao: Subscription;

  // evita que uma resposta antiga sobrescreva uma busca mais nova
  private ultimaBusca = 0;

  constructor(
    private router: Router,
    private apiService: ApiService,
    private changeDetectorRef: ChangeDetectorRef
  ) {

    this.inscricao = this.digitacao
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(valor => this.buscar(valor));

  }

  aoDigitar(): void {
    this.digitacao.next(this.texto.trim());
  }

  buscarAgora(): void {
    this.buscar(this.texto.trim());
  }

  private buscar(nome: string): void {

    if (nome === '') {
      this.resultados = [];
      this.buscou = false;
      this.carregando = false;
      this.changeDetectorRef.detectChanges();
      return;
    }

    const numero = ++this.ultimaBusca;

    this.carregando = true;

    this.apiService.buscarUsuarios(nome).subscribe({

      next: itens => {

        if (numero !== this.ultimaBusca) {
          return;
        }

        this.resultados = itens.map(item => ({
          id: item.id,
          nome: item.nome,
          avatar: item.avatar ?? null
        }));

        this.buscou = true;
        this.carregando = false;
        this.changeDetectorRef.detectChanges();

      },

      error: erro => {

        if (numero !== this.ultimaBusca) {
          return;
        }

        console.error('Erro ao buscar usuários:', erro);

        this.resultados = [];
        this.buscou = true;
        this.carregando = false;
        this.changeDetectorRef.detectChanges();

      }

    });

  }

  inicial(nome: string): string {
    return (nome || '?').charAt(0).toUpperCase();
  }

  abrirPerfil(usuario: UsuarioBusca): void {
    this.router.navigate(['/perfil', usuario.id]);
  }

  ngOnDestroy(): void {
    this.inscricao.unsubscribe();
  }

}
