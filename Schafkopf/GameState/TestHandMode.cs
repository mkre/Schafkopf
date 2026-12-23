using System;
using System.Collections.Generic;
using System.Linq;
using Schafkopf.Models;

namespace Schafkopf.GameState
{
    ///<summary>
    /// Developer test mode (server-side only, not exposed in the UI).
    /// Allows fixing the hand cards of specific players via the
    /// SCHAFKOPF_TEST_HANDS environment variable, e.g.:
    ///
    ///   SCHAFKOPF_TEST_HANDS="Alice:Schellen-3,Herz-3,Gras-3,Eichel-3,Eichel-2,Gras-2"
    ///
    /// Format: "PlayerName:Color-Number,Color-Number,...;OtherPlayer:..."
    /// Cards use the same "Color-Number" notation as Card.ToString()
    /// (2 = Unter, 3 = Ober, 4 = Koenig, 11 = Ass).
    /// The specified cards are swapped into the named player's hand after
    /// the regular (random) distribution; the replaced cards go to the
    /// players who originally held the requested cards.
    /// Invalid entries are logged to the console and skipped.
    ///</summary>
    public static class TestHandMode
    {
        public const string EnvVarName = "SCHAFKOPF_TEST_HANDS";

        public static void Apply(List<PlayerState> playingPlayers)
        {
            string config = Environment.GetEnvironmentVariable(EnvVarName);
            if (string.IsNullOrWhiteSpace(config))
            {
                return;
            }
            foreach (string entry in config.Split(';', StringSplitOptions.RemoveEmptyEntries))
            {
                ApplyEntry(playingPlayers, entry.Trim());
            }
        }

        private static void ApplyEntry(List<PlayerState> playingPlayers, string entry)
        {
            string[] parts = entry.Split(':', 2);
            if (parts.Length != 2)
            {
                Log($"Ignoring invalid test hand entry \"{entry}\" (expected \"PlayerName:Card1,Card2,...\")");
                return;
            }
            string playerName = parts[0].Trim();
            PlayerState target = playingPlayers.SingleOrDefault(p => string.Equals(p.Name, playerName, StringComparison.OrdinalIgnoreCase));
            if (target == null)
            {
                Log($"Ignoring test hand for unknown player \"{playerName}\"");
                return;
            }
            List<Card> desiredCards = new List<Card>();
            foreach (string cardString in parts[1].Split(',', StringSplitOptions.RemoveEmptyEntries))
            {
                if (TryParseCard(cardString.Trim(), out Card card))
                {
                    desiredCards.Add(card);
                }
                else
                {
                    Log($"Ignoring invalid card \"{cardString}\" in test hand for \"{playerName}\"");
                }
            }
            if (desiredCards.Count == 0)
            {
                return;
            }
            if (desiredCards.Count > target.HandCards.Count)
            {
                Log($"Ignoring test hand for \"{playerName}\": {desiredCards.Count} cards requested, but a hand only holds {target.HandCards.Count} cards");
                return;
            }
            foreach (Card wanted in desiredCards)
            {
                SwapCardIntoHand(playingPlayers, target, desiredCards, wanted);
            }
        }

        private static void SwapCardIntoHand(List<PlayerState> playingPlayers, PlayerState target, List<Card> desiredCards, Card wanted)
        {
            if (target.HandCards.Any(c => c.Color == wanted.Color && c.Number == wanted.Number))
            {
                return;
            }
            PlayerState holder = playingPlayers.SingleOrDefault(p => p.HandCards.Any(c => c.Color == wanted.Color && c.Number == wanted.Number));
            if (holder == null)
            {
                Log($"Cannot give {wanted} to \"{target.Name}\": card is not part of the deck");
                return;
            }
            Card giveAway = target.HandCards.First(c => !desiredCards.Any(d => d.Color == c.Color && d.Number == c.Number));
            holder.HandCards.RemoveAll(c => c.Color == wanted.Color && c.Number == wanted.Number);
            target.HandCards.Remove(giveAway);
            target.HandCards.Add(wanted);
            holder.HandCards.Add(giveAway);
        }

        private static bool TryParseCard(string cardString, out Card card)
        {
            card = null;
            string[] parts = cardString.Split('-');
            if (parts.Length != 2
                || !Enum.TryParse(parts[0], true, out Color color)
                || !int.TryParse(parts[1], out int number))
            {
                return false;
            }
            card = new Card(color, number);
            return true;
        }

        private static void Log(string message)
        {
            Console.WriteLine($"[TestHandMode] {message}");
        }
    }
}
