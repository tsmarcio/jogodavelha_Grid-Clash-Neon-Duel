<div align="center">

# ⚡ GRID CLASH: NEON DUEL

**Jogo da velha reinventado como um duelo de arcade 16-bit.**

### [🎮 JOGAR AGORA — demonstração online](https://tsmarcio.github.io/Grid-Clash-Neon-Duel/)

[![C#](https://img.shields.io/badge/C%23-.NET%208-512BD4?style=flat-square&logo=dotnet)](https://dotnet.microsoft.com/)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-CSS3-E34F26?style=flat-square&logo=html5&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-Multiplayer-24D6CE?style=flat-square)
![Arcade](https://img.shields.io/badge/Arcade-16--bit-FF426D?style=flat-square)

<img src="arena.webp" alt="Arena urbana em pixel art com Vex e Knox, lutadores originais" width="100%">

</div>

## Visão geral

O meu primeiro projeto de desenvolvimento de software, originalmente um jogo da velha em C# no terminal, evoluiu para uma experiência visual de arcade. **Vex (X)** e **Knox (O)** disputam rounds em uma arena urbana retrô com personagens e cenário originais.

O repositório demonstra lógica de programação, validação de regras, algoritmos de busca adversarial, desenvolvimento front-end responsivo, comunicação em tempo real e organização de código.

## Experimente

1. Abra a [demonstração online](https://tsmarcio.github.io/Grid-Clash-Neon-Duel/).
2. Escolha o modo **Jogador × CPU**, **Dois jogadores** ou **Duelo online · convite**.
3. Clique nas casas ou use as teclas de 1 a 9 para jogar. Três peças em linha vencem o round.

### Duelo online à distância

1. Selecione **Duelo online · convite**, clique em **Criar sala** e aguarde o link.
2. Clique em **Copiar link** e envie-o ao adversário.
3. O convidado abre o link em outro navegador/dispositivo e o tabuleiro é sincronizado na mesma partida.
4. O anfitrião joga como Vex (X); o convidado, como Knox (O). O anfitrião controla novos rounds e o placar da sala.

A versão web é estática, hospedada no GitHub Pages. O modo online usa **WebRTC DataChannel** com sinalização via PeerJS Cloud (serviço público de terceiros), sem cadastro ou banco de dados dedicado. O anfitrião precisa permanecer com a página aberta. Redes restritivas, bloqueios de NAT, indisponibilidade do serviço ou ausência de conectividade direta podem impedir a conexão; uma infraestrutura TURN própria seria recomendada para uma implantação de produção.

## Funcionalidades

| Recurso | Implementação |
|---|---|
| Versão web | Interface em pixel art, adaptável a celular e desktop |
| Dois jogadores locais | Turnos alternados no mesmo dispositivo |
| CPU | Fácil, Normal e Imbatível (Minimax) |
| Duelo online | Salas por convite e sincronização P2P; anfitrião valida as jogadas |
| Placar | Vitórias, empates e rounds; persistência local fora das salas |
| Acessibilidade | Teclado, labels nas células, foco visível e redução de movimento |
| Console C# | Regras encapsuladas, entrada segura, CPU Minimax e opção de revanche |

## Arquitetura

```text
Grid-Clash-Neon-Duel/
├── index.html             # Interface web do arcade
├── styles.css             # Tema visual, efeitos CRT e responsividade
├── app.js                 # Estado, eventos, placar e interface
├── game-core.js           # Regras puras e CPU Minimax (JavaScript)
├── online.js              # Transporte WebRTC e salas por convite
├── arena.webp             # Arte original
├── game-core.test.cjs     # Testes automatizados do motor JavaScript
├── Jvelha01/              # Aplicação console C# / .NET 8
│   ├── Game.cs            # Regras isoladas e IA Minimax
│   ├── Program.cs         # Interface e execução de testes simples
│   └── Jvelha01.csproj
├── Jvelha01.sln
└── docs/                  # Documentação técnica
```

**Nota:** a aplicação web utiliza seu próprio motor JavaScript; a versão console implementa as mesmas regras em C#. Não há uma API .NET conectada à página.

## Executar localmente

### Web

Abra `index.html` ou, de preferência, sirva a pasta do projeto por um servidor HTTP:

```bash
python -m http.server 8080
```

Abra `http://localhost:8080`. Para os modos CPU e local, nenhuma dependência ou cadastro é necessário.

### Console C# / .NET 8

```bash
dotnet run --project Jvelha01
```

Abra também a solução `Jvelha01.sln` no Visual Studio. O código foi reorganizado sem eliminar o histórico do projeto original.

### Testes

```bash
node --test game-core.test.cjs
dotnet run --project Jvelha01 -- --self-test
```

O teste JavaScript cobre todas as oito linhas de vitória, empate, jogadas inválidas, decisões da CPU normal e verifica que a CPU Minimax não perde contra nenhuma sequência possível de X. O console também inclui três cenários de autoteste.

## Tecnologias e competências

- C# / .NET 8, programação orientada a objetos e algoritmos.
- JavaScript moderno, HTML5, CSS3, DOM e LocalStorage.
- Minimax, validação de estado e separação entre regras e interface.
- WebRTC / PeerJS, conexão P2P e protocolo de sincronização de jogadas.
- Git, GitHub Pages e documentação técnica.

A arte 16-bit foi gerada para este projeto, com lutadores originais. Não são utilizados sprites, personagens ou cenários de franquias existentes.

## Autor

**Márcio Teles** — [GitHub](https://github.com/tsmarcio)

Projeto de portfólio criado a partir da primeira aplicação em C# e aprimorado em 2026. Documentação histórica em [docs/boas-praticas](docs/boas-praticas/).
