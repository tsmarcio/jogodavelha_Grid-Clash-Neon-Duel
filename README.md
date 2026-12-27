<div align="center">

# ⚡ GRID CLASH: NEON DUEL

**Jogo da velha reinventado como um duelo de arcade 16-bit.**

### [🎮 JOGAR AGORA — demonstração online](https://tsmarcio.github.io/jogodavelha_Grid-Clash-Neon-Duel/)

[![C#](https://img.shields.io/badge/C%23-.NET%208-512BD4?style=flat-square&logo=dotnet)](https://dotnet.microsoft.com/)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-CSS3-E34F26?style=flat-square&logo=html5&logoColor=white)
![MQTT](https://img.shields.io/badge/MQTT-Multiplayer-24D6CE?style=flat-square)
![Arcade](https://img.shields.io/badge/Arcade-16--bit-FF426D?style=flat-square)

<img src="arena.webp" alt="Arena urbana em pixel art com Vex e Knox, lutadores originais" width="100%">

</div>

## Telas reais do jogo

**Arena inicial** — escolha um modo e comece um round.

<img src="01-arena.jpg" alt="Tela inicial da arena Grid Clash" width="100%">

| Partida local | Tela de vitória |
|---|---|
| <img src="02-duelo.jpg" alt="Jogadas com rostos dos lutadores" width="100%"> | <img src="03-vitoria.jpg" alt="Vitória com placar atualizado" width="100%"> |

**Duelo online validado** — tela do convidado após partida sincronizada em dois navegadores.

<img src="04-duelo-online.jpg" alt="Convidado online com vitória e placar sincronizados" width="100%">

## Visão geral

O meu primeiro projeto de desenvolvimento de software, originalmente um jogo da velha em C# no terminal, evoluiu para uma experiência visual de arcade. **Vex (X)** e **Knox (O)** disputam rounds em uma arena urbana retrô com personagens e cenário originais.

O repositório demonstra lógica de programação, validação de regras, algoritmos de busca adversarial, desenvolvimento front-end responsivo, comunicação em tempo real e organização de código.

## Experimente

1. Abra a [demonstração online](https://tsmarcio.github.io/jogodavelha_Grid-Clash-Neon-Duel/).
2. Escolha o modo **Jogador × CPU**, **Dois jogadores** ou **Duelo online · convite**.
3. Clique nas casas ou use as teclas de 1 a 9 para jogar. Três peças em linha vencem o round.

### Duelo online à distância

1. Selecione **Duelo online · convite**, clique em **Criar sala** e aguarde o link.
2. Clique em **Copiar link** e envie-o ao adversário.
3. O convidado abre o link em outro navegador/dispositivo e o tabuleiro é sincronizado na mesma partida.
4. O anfitrião joga como Vex (X); o convidado, como Knox (O). O anfitrião controla novos rounds e o placar da sala.

A versão web é estática, hospedada no GitHub Pages. O modo online usa **MQTT sobre WebSocket seguro** para sincronização em tempo real, com mensagens de jogo criptografadas por AES-GCM e uma chave aleatória no convite. O anfitrião deve permanecer com a página aberta. A demonstração depende de brokers públicos de teste ([EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker) / [Mosquitto](https://test.mosquitto.org/)), que podem estar indisponíveis ou bloqueados por algumas redes; um broker dedicado com autenticação e controle de acesso é recomendado em produção. Não são transmitidos nomes, cadastros ou dados pessoais.

### Perfil e score

1. Clique em **Entrar · Guardar score**.
2. Informe um usuário de 3 a 24 caracteres e uma senha de pelo menos 6 caracteres; clique em **Criar perfil**. Nas próximas visitas, use **Entrar**.
3. Jogue normalmente. O perfil registra partidas, vitórias, derrotas e empates, inclusive nos duelos online. No modo local, o perfil representa Vex (X).
4. Abra **Meu score** para consultar o histórico. O placar local é restaurado ao entrar; zerar o placar não apaga o histórico acumulado.

O cadastro é **local ao navegador**, com hash PBKDF2-SHA-256, salt aleatório e armazenamento local. A senha não é transmitida ao broker nem gravada em texto puro. Esta é uma demonstração de perfis, não uma autenticação de servidor: não há sincronização de contas entre dispositivos, o armazenamento pode ser alterado pelo próprio usuário e limpar os dados do navegador apaga os perfis. Não reutilize senhas de outros serviços. É possível jogar sem cadastro.

## Funcionalidades

| Recurso | Implementação |
|---|---|
| Versão web | Interface em pixel art, adaptável a celular e desktop |
| Dois jogadores locais | Turnos alternados no mesmo dispositivo |
| CPU | Fácil, Normal e Imbatível (Minimax) |
| Duelo online | Salas por convite e sincronização em tempo real; anfitrião valida as jogadas |
| Placar | Vitórias, empates e rounds; persistência local fora das salas |
| Perfil e histórico | Cadastro local, login e estatísticas individuais persistidas |
| Acessibilidade | Teclado, labels nas células, foco visível e redução de movimento |
| Console C# | Regras encapsuladas, entrada segura, CPU Minimax e opção de revanche |

## Arquitetura

```text
jogodavelha_Grid-Clash-Neon-Duel/
├── index.html             # Interface web do arcade
├── styles.css             # Tema visual, efeitos CRT e responsividade
├── app.js                 # Estado, eventos, placar e interface
├── game-core.js           # Regras puras e CPU Minimax (JavaScript)
├── online.js              # Transporte MQTT e salas por convite
├── profiles.js            # Perfis, verificação de senha e score local
├── arena.webp             # Arte original
├── game-core.test.cjs     # Testes automatizados do motor JavaScript
├── online.test.cjs        # Teste de protocolo com broker simulado
├── profiles.test.cjs      # Testes de perfis e persistência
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
node --test game-core.test.cjs online.test.cjs profiles.test.cjs
dotnet run --project Jvelha01 -- --self-test
```

O teste JavaScript cobre todas as oito linhas de vitória, empate, jogadas inválidas, decisões da CPU normal e verifica que a CPU Minimax não perde contra nenhuma sequência possível de X. O teste de protocolo usa um broker simulado para validar convite, criptografia, troca de mensagens e desconexão. O duelo online foi adicionalmente validado na página publicada em duas abas: movimentos, vitória, placar, próximo round e encerramento da sala. Os testes de perfis verificam cadastro, hash de senha, tentativas inválidas, isolamento entre usuários e persistência do histórico. O console também inclui três cenários de autoteste.

## Tecnologias e competências

- C# / .NET 8, programação orientada a objetos e algoritmos.
- JavaScript moderno, HTML5, CSS3, DOM e LocalStorage.
- Minimax, validação de estado e separação entre regras e interface.
- MQTT / WebSocket, criptografia AES-GCM e protocolo de sincronização de jogadas.
- Git, GitHub Pages e documentação técnica.

A arte 16-bit foi gerada para este projeto, com lutadores originais. Não são utilizados sprites, personagens ou cenários de franquias existentes.

## Autor

**Márcio Teles** — [GitHub](https://github.com/tsmarcio)

Projeto de portfólio criado a partir da primeira aplicação em C# e aprimorado em 2026. Documentação histórica em [docs/boas-praticas](docs/boas-praticas/).
