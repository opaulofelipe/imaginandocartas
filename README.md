# Imaginando Cartas

Sorteador minimalista de cartas de conceitos inspirado no jogo de tabuleiro **Concept**, com interface elegante no formato de carta vertical retangular.

## Banco de dados

**550 itens únicos** em português, organizados em **10 categorias** e **3 níveis de dificuldade** (*Fácil*, *Difícil* e *Desafiador*):

- **Filmes e Séries** (56)
- **Pessoas Famosas** (54)
- **Personalidades Históricas** (56)
- **Acontecimentos** (52)
- **Objetos** (62)
- **Animais** (56)
- **Comidas e Bebidas** (56)
- **Lugares e Monumentos** (52)
- **Personagens e Mitologia** (50)
- **Expressões e Conceitos** (56)

## Recursos

- **Carta vertical colecionável** com frente em papel creme, verso escuro com trama geométrica, índices nos cantos e proporção clássica de baralho.
- **Sorteio sem repetição** usando embaralhamento Fisher-Yates (com opção de reembaralhar a qualquer momento).
- **Virar / ocultar carta** para esconder o conceito secreto ao passar o dispositivo na mesa.
- **Filtros discretos** por dificuldade e categorias, além do histórico das últimas cartas sorteadas.
- **Atalhos de teclado**: `Espaço` / `Enter` para sortear, `V` para virar/ocultar e `F` para abrir filtros (e gesto de deslizar no mobile).

## Como executar

Por usar módulos ES (`type="module"`), sirva a pasta por um servidor HTTP estático local:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador.