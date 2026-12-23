using Xunit;
using Schafkopf.GameState;
using Schafkopf.Models;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Schafkopf.UnitTests
{
    public class TestHandModeTest
    {
        private static List<PlayerState> CreateShortHandPlayers()
        {
            // Full short deck (24 cards), one color per player
            return new List<PlayerState>
            {
                CreatePlayer("P1", Color.Schellen),
                CreatePlayer("P2", Color.Herz),
                CreatePlayer("P3", Color.Gras),
                CreatePlayer("P4", Color.Eichel),
            };
        }

        private static PlayerState CreatePlayer(string name, Color color)
        {
            PlayerState player = new PlayerState(name, "");
            player.HandCards = new List<Card>
            {
                new Card(color, 9),
                new Card(color, 10),
                new Card(color, 2),
                new Card(color, 3),
                new Card(color, 4),
                new Card(color, 11),
            };
            return player;
        }

        private static List<string> AllCards(List<PlayerState> players)
        {
            return players.SelectMany(p => p.HandCards).Select(c => c.ToString()).OrderBy(s => s).ToList();
        }

        private void WithEnvVar(string value, Action test)
        {
            string previous = Environment.GetEnvironmentVariable(TestHandMode.EnvVarName);
            try
            {
                Environment.SetEnvironmentVariable(TestHandMode.EnvVarName, value);
                test();
            }
            finally
            {
                Environment.SetEnvironmentVariable(TestHandMode.EnvVarName, previous);
            }
        }

        [Fact]
        public void Apply_GivesRequestedCardsToTargetPlayer()
        {
            WithEnvVar("P1:Eichel-3,Gras-3,Herz-3,Schellen-3,Eichel-2,Gras-2", () =>
            {
                List<PlayerState> players = CreateShortHandPlayers();
                List<string> cardsBefore = AllCards(players);

                TestHandMode.Apply(players);

                PlayerState p1 = players[0];
                Assert.Equal(
                    new string[] { "Eichel-2", "Eichel-3", "Gras-2", "Gras-3", "Herz-3", "Schellen-3" },
                    p1.HandCards.Select(c => c.ToString()).OrderBy(s => s).ToArray());
                // No card may be lost or duplicated by the swaps
                Assert.Equal(cardsBefore, AllCards(players));
                // The requested hand is a "Sie" hand
                Assert.Same(p1, Schafkopf.GameState.GameState.GetPlayerWithSie(players, isShortHand: true));
            });
        }

        [Fact]
        public void Apply_PartialHand_KeepsRemainingRandomCards()
        {
            WithEnvVar("P1:Eichel-11,Gras-11", () =>
            {
                List<PlayerState> players = CreateShortHandPlayers();
                List<string> cardsBefore = AllCards(players);

                TestHandMode.Apply(players);

                PlayerState p1 = players[0];
                Assert.Equal(6, p1.HandCards.Count);
                Assert.Contains(p1.HandCards, c => c.Color == Color.Eichel && c.Number == 11);
                Assert.Contains(p1.HandCards, c => c.Color == Color.Gras && c.Number == 11);
                Assert.Equal(cardsBefore, AllCards(players));
            });
        }

        [Fact]
        public void Apply_UnknownPlayer_LeavesHandsUntouched()
        {
            WithEnvVar("Nobody:Eichel-3", () =>
            {
                List<PlayerState> players = CreateShortHandPlayers();
                List<string> cardsBefore = AllCards(players);

                TestHandMode.Apply(players);

                Assert.Equal(cardsBefore, AllCards(players));
            });
        }

        [Fact]
        public void Apply_CardNotInDeck_IsSkipped()
        {
            // 7s and 8s do not exist in the short deck
            WithEnvVar("P1:Schellen-7,Eichel-11", () =>
            {
                List<PlayerState> players = CreateShortHandPlayers();
                List<string> cardsBefore = AllCards(players);

                TestHandMode.Apply(players);

                PlayerState p1 = players[0];
                Assert.DoesNotContain(p1.HandCards, c => c.Color == Color.Schellen && c.Number == 7);
                Assert.Contains(p1.HandCards, c => c.Color == Color.Eichel && c.Number == 11);
                Assert.Equal(cardsBefore, AllCards(players));
            });
        }

        [Fact]
        public void Apply_MultiplePlayers_SupportsSemicolonSeparatedEntries()
        {
            WithEnvVar("P1:Eichel-11;P2:Gras-11", () =>
            {
                List<PlayerState> players = CreateShortHandPlayers();
                List<string> cardsBefore = AllCards(players);

                TestHandMode.Apply(players);

                Assert.Contains(players[0].HandCards, c => c.Color == Color.Eichel && c.Number == 11);
                Assert.Contains(players[1].HandCards, c => c.Color == Color.Gras && c.Number == 11);
                Assert.Equal(cardsBefore, AllCards(players));
            });
        }

        [Fact]
        public void Apply_WithoutEnvVar_IsNoOp()
        {
            WithEnvVar(null, () =>
            {
                List<PlayerState> players = CreateShortHandPlayers();
                List<string> cardsBefore = AllCards(players);

                TestHandMode.Apply(players);

                Assert.Equal(cardsBefore, AllCards(players));
            });
        }
    }
}
