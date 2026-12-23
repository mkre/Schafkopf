using Xunit;
using Schafkopf.GameState;
using Schafkopf.Models;
using System.Collections.Generic;
using System.Linq;

namespace Schafkopf.UnitTests
{
    public class SieTest
    {
        private static PlayerState CreatePlayer(string name, params Card[] cards)
        {
            PlayerState player = new PlayerState(name, "");
            player.HandCards = new List<Card>(cards);
            return player;
        }

        private static Card[] AllObers => new Card[]
        {
            new Card(Color.Schellen, 3),
            new Card(Color.Herz, 3),
            new Card(Color.Gras, 3),
            new Card(Color.Eichel, 3),
        };

        private static Card[] AllUnters => new Card[]
        {
            new Card(Color.Schellen, 2),
            new Card(Color.Herz, 2),
            new Card(Color.Gras, 2),
            new Card(Color.Eichel, 2),
        };

        private static List<PlayerState> FourPlayers(PlayerState sieCandidate)
        {
            return new List<PlayerState>
            {
                sieCandidate,
                CreatePlayer("P2", new Card(Color.Schellen, 9), new Card(Color.Schellen, 10)),
                CreatePlayer("P3", new Card(Color.Herz, 9), new Card(Color.Herz, 10)),
                CreatePlayer("P4", new Card(Color.Gras, 9), new Card(Color.Gras, 10)),
            };
        }

        [Fact]
        public void ShortHand_AllObersAndTwoHighestUnters_IsSie()
        {
            PlayerState candidate = CreatePlayer("P1", AllObers
                .Concat(new Card[] { new Card(Color.Eichel, 2), new Card(Color.Gras, 2) })
                .ToArray());

            PlayerState result = Schafkopf.GameState.GameState.GetPlayerWithSie(FourPlayers(candidate), isShortHand: true);

            Assert.Same(candidate, result);
        }

        [Fact]
        public void ShortHand_AllObersButLowerUnters_IsNoSie()
        {
            // Herz- and Schellen-Unter are not the two highest Unters
            PlayerState candidate = CreatePlayer("P1", AllObers
                .Concat(new Card[] { new Card(Color.Herz, 2), new Card(Color.Schellen, 2) })
                .ToArray());

            PlayerState result = Schafkopf.GameState.GameState.GetPlayerWithSie(FourPlayers(candidate), isShortHand: true);

            Assert.Null(result);
        }

        [Fact]
        public void ShortHand_ObersSplitAcrossPlayers_IsNoSie()
        {
            List<PlayerState> players = new List<PlayerState>
            {
                CreatePlayer("P1", new Card(Color.Schellen, 3), new Card(Color.Herz, 3), new Card(Color.Eichel, 2), new Card(Color.Gras, 2)),
                CreatePlayer("P2", new Card(Color.Gras, 3), new Card(Color.Eichel, 3)),
                CreatePlayer("P3", new Card(Color.Schellen, 9)),
                CreatePlayer("P4", new Card(Color.Herz, 9)),
            };

            PlayerState result = Schafkopf.GameState.GameState.GetPlayerWithSie(players, isShortHand: true);

            Assert.Null(result);
        }

        [Fact]
        public void LongHand_AllObersAndAllUnters_IsSie()
        {
            PlayerState candidate = CreatePlayer("P1", AllObers.Concat(AllUnters).ToArray());

            PlayerState result = Schafkopf.GameState.GameState.GetPlayerWithSie(FourPlayers(candidate), isShortHand: false);

            Assert.Same(candidate, result);
        }

        [Fact]
        public void LongHand_AllObersButOnlyThreeUnters_IsNoSie()
        {
            PlayerState candidate = CreatePlayer("P1", AllObers
                .Concat(AllUnters.Take(3))
                .ToArray());

            PlayerState result = Schafkopf.GameState.GameState.GetPlayerWithSie(FourPlayers(candidate), isShortHand: false);

            Assert.Null(result);
        }

        [Fact]
        public void LessThanFourPlayers_IsNoSie()
        {
            PlayerState candidate = CreatePlayer("P1", AllObers
                .Concat(new Card[] { new Card(Color.Eichel, 2), new Card(Color.Gras, 2) })
                .ToArray());
            List<PlayerState> players = FourPlayers(candidate);
            players.RemoveAt(3);

            PlayerState result = Schafkopf.GameState.GameState.GetPlayerWithSie(players, isShortHand: true);

            Assert.Null(result);
        }
    }
}
