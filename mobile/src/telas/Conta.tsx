// Aba "Conta" unificada (estilo Airbnb):
// - Visitante: preferências (tema escuro, salvos), transparência e cartão discreto
//   de acesso ao fluxo de Login para gestores e parceiros.
// - Gestor autenticado: perfil administrativo, atalhos do workspace, preferências e saída.
import { Text, View } from 'react-native';
import { api } from '../api';
import {
  Botao,
  Cartao,
  Etiqueta,
  Icone,
  Interruptor,
  ItemLista,
  Tela,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, tipo, useTema } from '../tema';

const nomesPerfil = {
  AdministradorPlataforma: 'Administrador da plataforma',
  AdministradorEquipamento: 'Gestor de equipamento cultural',
  AdministradorEstabelecimento: 'Gestor gastronômico',
};

function iniciais(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function Conta() {
  const { sessao, sair, ir, trocarAba, salvos } = useApp();
  const { cores, escuro, alternar } = useTema();

  async function sairDaConta() {
    try {
      if (sessao) await api.logout(sessao.token);
    } finally {
      sair();
    }
  }

  // ---------- Visão do Gestor autenticado ----------
  if (sessao) {
    const admin = sessao.administrador;
    return (
      <Tela
        modo="aba"
        eyebrow="ÁREA ADMINISTRATIVA"
        titulo="Sua conta"
        subtitulo="Gerencie sua sessão e as preferências do aplicativo."
      >
        <Cartao estilo={{ flexDirection: 'row', alignItems: 'center', gap: espaco.stack, padding: espaco.md }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: cores.secondaryFixed,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[tipo.headlineMd, { color: cores.primary, fontFamily: fonte.negrito }]}>
              {iniciais(admin.nome)}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[tipo.titleMd, { color: cores.onSurface }]}>{admin.nome}</Text>
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{admin.email}</Text>
            <View style={{ marginTop: 4 }}>
              <Etiqueta
                texto={nomesPerfil[admin.perfil]}
                cor={cores.onSecondaryFixed}
                fundo={cores.secondaryFixed}
              />
            </View>
          </View>
        </Cartao>

        <View style={{ gap: espaco.base }}>
          <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 }]}>
            NAVEGAÇÃO E PREFERÊNCIAS
          </Text>
          <Cartao estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
            <ItemLista
              icone="dashboard"
              titulo="Painel do gestor"
              subtitulo="Ver locais vinculados e gerenciar conteúdos"
              destaque
              onPress={() => trocarAba({ nome: 'painel' })}
            />
            <ItemLista
              icone="explore"
              titulo="Ver catálogo público"
              subtitulo="Visualizar como o visitante encontra os locais"
              onPress={() => trocarAba({ nome: 'explorar' })}
            />
            <ItemLista
              icone={escuro ? 'dark-mode' : 'light-mode'}
              titulo="Tema escuro"
              subtitulo={escuro ? 'Ativado' : 'Desativado'}
              direita={<Interruptor ativo={escuro} onAlternar={alternar} label="Alternar tema escuro" />}
            />
            <ItemLista
              icone="verified"
              titulo="Sobre os dados e fotos"
              subtitulo="Fontes públicas e licenças do projeto"
              semBorda
              onPress={() => ir({ nome: 'sobre' })}
            />
          </Cartao>
        </View>

        <Botao texto="Sair da conta" icone="logout" tipo="contorno" onPress={sairDaConta} />
      </Tela>
    );
  }

  // ---------- Visão do Visitante ----------
  return (
    <Tela
      modo="aba"
      eyebrow="PREFERÊNCIAS"
      titulo="Conta"
      subtitulo="Visitantes exploram todo o Cariri Cultural livremente, sem precisar criar conta."
    >
      {/* Preferências do visitante */}
      <View style={{ gap: espaco.base }}>
        <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 }]}>
          EXPERIÊNCIA NO APP
        </Text>
        <Cartao estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <ItemLista
            icone="bookmark-border"
            titulo="Locais salvos"
            subtitulo={
              salvos.length > 0
                ? `${salvos.length} ${salvos.length === 1 ? 'lugar salvo' : 'lugares salvos'} para sua visita`
                : 'Guarde seus lugares favoritos no Cariri'
            }
            destaque
            onPress={() => trocarAba({ nome: 'salvos' })}
          />
          <ItemLista
            icone={escuro ? 'dark-mode' : 'light-mode'}
            titulo="Aparência escura"
            subtitulo={escuro ? 'Usando tema escuro' : 'Usando tema claro'}
            direita={<Interruptor ativo={escuro} onAlternar={alternar} label="Alternar tema escuro" />}
          />
          <ItemLista
            icone="verified"
            titulo="Sobre os dados e fotos"
            subtitulo="Transparência, fontes citadas e licenças"
            semBorda
            onPress={() => ir({ nome: 'sobre' })}
          />
        </Cartao>
      </View>

      {/* Entrada limpa para o fluxo de login administrativo (padrão Airbnb) */}
      <View style={{ gap: espaco.base, marginTop: espaco.base }}>
        <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 }]}>
          PARCEIROS E GESTÃO
        </Text>
        <Cartao
          estilo={{
            gap: espaco.sm,
            padding: espaco.md,
            backgroundColor: cores.surfaceContainerLow,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: cores.secondaryFixed,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icone nome="storefront" tamanho={22} cor={cores.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[tipo.titleMd, { color: cores.onSurface }]}>
                Gerencia um espaço no Cariri?
              </Text>
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                Equipamentos culturais, restaurantes e curadoria
              </Text>
            </View>
          </View>

          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>
            Entre com sua conta administrativa para publicar equipamentos culturais, manter atrações atualizadas e divulgar ofertas.
          </Text>

          <View style={{ marginTop: 4 }}>
            <Botao
              texto="Acessar como gestor"
              icone="login"
              tipo="primario"
              onPress={() => ir({ nome: 'login' })}
            />
          </View>
        </Cartao>
      </View>
    </Tela>
  );
}
