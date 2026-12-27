using GridClash;

if (args.Contains("--self-test"))
{
    var test = new Game();
    if (!test.TryMove(0) || test.TryMove(0) || test.TryMove(-1) ||
        !test.TryMove(3) || !test.TryMove(1) || !test.TryMove(4) ||
        !test.TryMove(2) || test.Status != Outcome.X || test.TryMove(5))
        throw new InvalidOperationException("Falha no teste de regras.");
    var cpuTest = new Game();
    cpuTest.TryMove(0); cpuTest.TryMove(4); cpuTest.TryMove(1);
    if (cpuTest.BestCpuMove() != 2) throw new InvalidOperationException("Falha no bloqueio da CPU.");
    var draw = new Game();
    foreach (int move in new[] { 0, 1, 2, 4, 3, 5, 7, 6, 8 })
        if (!draw.TryMove(move)) throw new InvalidOperationException("Jogada de teste inválida.");
    if (draw.Status != Outcome.Draw) throw new InvalidOperationException("Falha no empate.");
    Console.WriteLine("Grid Clash: 3 cenários de teste concluídos.");
    return;
}

Console.WriteLine("=== GRID CLASH: NEON DUEL ===");
Console.WriteLine("VEX (X)  vs  KNOX (O)");
Console.Write("Modo: 1 - Dois jogadores | 2 - CPU: ");
var mode = Console.ReadLine();
if (mode is null) return;
bool cpu = mode.Trim() == "2";
int x = 0, o = 0, draws = 0, round = 1;
while (true)
{
    var game = new Game();
    while (game.Status == Outcome.Playing)
    {
        Console.WriteLine($"\nROUND {round:00} | VEX {x:00} - {o:00} KNOX | Empates: {draws:00}");
        ShowBoard(game);
        if (cpu && game.Turn == 'O')
        {
            int move = game.BestCpuMove()!.Value;
            Console.WriteLine($"KNOX escolheu a casa {move + 1}.");
            game.TryMove(move);
            continue;
        }
        Console.Write($"{(game.Turn == 'X' ? "VEX" : "KNOX")} ({game.Turn}), escolha uma casa de 1 a 9 ou Q para sair: ");
        string? input = Console.ReadLine();
        if (input is null || input.Trim().Equals("q", StringComparison.OrdinalIgnoreCase)) return;
        if (!int.TryParse(input, out int position) || !game.TryMove(position - 1))
            Console.WriteLine("Jogada inválida. Escolha uma casa vazia.");
    }
    ShowBoard(game);
    switch (game.Status)
    {
        case Outcome.X: x++; Console.WriteLine("K.O.! VEX venceu!"); break;
        case Outcome.O: o++; Console.WriteLine("K.O.! KNOX venceu!"); break;
        case Outcome.Draw: draws++; Console.WriteLine("Empate!"); break;
    }
    Console.Write("Próximo round? (S/N): ");
    if (!string.Equals(Console.ReadLine()?.Trim(), "s", StringComparison.OrdinalIgnoreCase)) break;
    round++;
}

static void ShowBoard(Game game)
{
    for (int row = 0; row < 3; row++)
    {
        string[] values = Enumerable.Range(row * 3, 3)
            .Select(i => game.Board[i] == '\0' ? (i + 1).ToString() : game.Board[i].ToString())
            .ToArray();
        Console.WriteLine(" " + string.Join(" | ", values));
        if (row < 2) Console.WriteLine("---+---+---");
    }
}
