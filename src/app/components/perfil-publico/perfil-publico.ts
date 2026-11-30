import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar';
import { ApiService } from '../../services/api.service';
import { SessaoService } from '../../services/sessao.service';

@Component({
  selector: 'app-perfil-publico',
  standalone: true,
  imports: [CommonModule, SidebarComponent],
  templateUrl: './perfil-publico.html',
  styleUrl: './perfil-publico.css'
})
export class PerfilPublico implements OnInit {

  // id do perfil que está sendo exibido (o da rota, ou o do próprio usuário)
  idPerfil = 0;

  nome = '';
  biografia = '';
  links = '';
  avatarUrl: string | null = null;

  titulos = 0;
  publicacoes = 0;
  colecoes = 0;
  grupos = 0;

  // dono deixou o perfil privado: só nome e foto aparecem
  privado = false;

  carregando = false;

  naoEncontrado = false;

  // ===== SEGUIR =====

  segue = false;

  salvandoSeguir = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    // o mesmo componente é reaproveitado ao ir de /perfil/1 para /perfil/2,
    // então escuta a mudança do parâmetro em vez de ler só uma vez
    this.route.paramMap.subscribe(params => {

      const idRota = Number(params.get('id'));

      this.idPerfil = idRota || SessaoService.idUsuario();

      this.carregar();

    });

  }

  get ehMeuPerfil(): boolean {
    return this.idPerfil === SessaoService.idUsuario();
  }

  carregar(): void {

    if (!this.idPerfil) {
      return;
    }

    this.carregando = true;
    this.naoEncontrado = false;
    this.segue = false;

    this.apiService.obterPerfilPublico(this.idPerfil).subscribe({

      next: perfil => {

        this.nome = perfil.nome;
        this.biografia = perfil.biografia ?? '';
        this.links = perfil.links ?? '';
        this.avatarUrl = perfil.avatar ?? null;
        this.privado = !!perfil.privado;

        this.titulos = perfil.titulos;
        this.publicacoes = perfil.publicacoes;
        this.colecoes = perfil.colecoes;
        this.grupos = perfil.grupos;

        this.carregando = false;
        this.changeDetectorRef.detectChanges();

        this.carregarSegue();

      },

      error: erro => {

        console.error('Erro ao carregar perfil público:', erro);

        this.naoEncontrado = erro.status === 404;
        this.carregando = false;
        this.changeDetectorRef.detectChanges();

      }

    });

  }

  private carregarSegue(): void {

    if (this.ehMeuPerfil) {
      return;
    }

    this.apiService.segueUsuario(this.idPerfil).subscribe({

      next: resposta => {
        this.segue = resposta.segue;
        this.changeDetectorRef.detectChanges();
      },

      error: erro => console.error('Erro ao verificar se segue:', erro)

    });

  }

  alternarSeguir(): void {

    const sessao = SessaoService.usuario();

    if (!sessao || this.ehMeuPerfil || this.salvandoSeguir) {
      return;
    }

    this.salvandoSeguir = true;

    const chamada = this.segue
      ? this.apiService.deixarDeSeguirUsuario(sessao.id, this.idPerfil)
      : this.apiService.seguirUsuario(sessao.id, this.idPerfil);

    chamada.subscribe({

      next: () => {

        this.segue = !this.segue;
        this.salvandoSeguir = false;
        this.changeDetectorRef.detectChanges();

      },

      error: erro => {

        console.error('Erro ao alterar seguir:', erro);

        this.salvandoSeguir = false;

        alert('Não foi possível atualizar. Tente novamente.');

        this.changeDetectorRef.detectChanges();

      }

    });

  }

  buscarUsuarios(): void {
    this.router.navigate(['/buscar-usuarios']);
  }

  get arroba(): string {
    return '@' + this.nome.toLowerCase().replace(/\s+/g, '');
  }

  get listaLinks(): string[] {
    return this.links
      .split('\n')
      .map(l => l.trim())
      .filter(l => l !== '');
  }

}
