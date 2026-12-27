namespace GridClash;

public enum Outcome { Playing, X, O, Draw }

public sealed class Game
{
    private readonly char[] board = new char[9];
    private static readonly int[][] Lines =
    [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    public char Turn { get; private set; } = 'X';
    public IReadOnlyList<char> Board => Array.AsReadOnly(board);
    public Outcome Status => Evaluate(board);

    public bool TryMove(int position)
    {
        if (position < 0 || position >= board.Length || board[position] != '\0' || Status != Outcome.Playing)
            return false;
        board[position] = Turn;
        Turn = Turn == 'X' ? 'O' : 'X';
        return true;
    }

    private static Outcome Evaluate(char[] state)
    {
        foreach (var line in Lines)
        {
            char first = state[line[0]];
            if (first != '\0' && state[line[1]] == first && state[line[2]] == first)
                return first == 'X' ? Outcome.X : Outcome.O;
        }
        return state.All(c => c != '\0') ? Outcome.Draw : Outcome.Playing;
    }

    public int? BestCpuMove()
    {
        if (Status != Outcome.Playing || Turn != 'O') return null;
        var state = (char[])board.Clone();
        int? choice = null;
        int best = int.MinValue;
        for (int i = 0; i < state.Length; i++)
        {
            if (state[i] != '\0') continue;
            state[i] = 'O';
            int value = Minimax(state, 'X', 1);
            state[i] = '\0';
            if (value > best) { best = value; choice = i; }
        }
        return choice;
    }

    private static int Minimax(char[] state, char player, int depth)
    {
        var outcome = Evaluate(state);
        if (outcome != Outcome.Playing)
            return outcome == Outcome.O ? 10 - depth : outcome == Outcome.X ? depth - 10 : 0;

        int best = player == 'O' ? int.MinValue : int.MaxValue;
        for (int i = 0; i < state.Length; i++)
        {
            if (state[i] != '\0') continue;
            state[i] = player;
            int value = Minimax(state, player == 'O' ? 'X' : 'O', depth + 1);
            state[i] = '\0';
            best = player == 'O' ? Math.Max(best, value) : Math.Min(best, value);
        }
        return best;
    }
}
