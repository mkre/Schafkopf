using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;

namespace Schafkopf.Models
{
    public static class CardDeckProvider
    {
        public const string DefaultCardDeck = "noto";

        /// <summary>
        /// Path of the folder inside the container that users can mount to sideload
        /// custom card decks. Each subfolder is one card deck. If the folder does not
        /// exist, no custom decks are available.
        /// </summary>
        public const string CustomDecksPath = "/carddecks";

        /// <summary>
        /// Matches a card file name, e.g. "Herz-11.svg" or "Eichel-4.png".
        /// Rank numbers: 11=Ass/Sau, 4=Koenig, 3=Ober, 2=Unter, plus 10/9/8/7.
        /// </summary>
        private static readonly Regex CardFileRegex = new Regex(
            @"^(Schellen|Herz|Gras|Eichel)-(7|8|9|10|2|3|4|11)\.([A-Za-z0-9]+)$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        /// <summary>
        /// Returns the names of all available card decks: the built-in decks from
        /// wwwroot/carddecks plus all decks from the mounted custom decks folder.
        /// Only folders that contain at least one valid card file are listed.
        /// </summary>
        public static List<string> GetAvailableDecks(IWebHostEnvironment env)
        {
            return GetAvailableDecks(env, CustomDecksPath);
        }

        public static List<string> GetAvailableDecks(IWebHostEnvironment env, string customDecksPath)
        {
            SortedSet<string> decks = new SortedSet<string>(StringComparer.Ordinal);
            AddDecksFromPath(Path.Combine(env.WebRootPath, "carddecks"), decks);
            AddDecksFromPath(customDecksPath, decks);
            return decks.ToList();
        }

        public static bool IsValidDeck(IWebHostEnvironment env, string deck)
        {
            return !String.IsNullOrEmpty(deck) && GetAvailableDecks(env).Contains(deck);
        }

        /// <summary>
        /// Returns the file extension (without dot, lowercase) used by the card files
        /// of the given deck, e.g. "svg" or "png". Custom decks (mounted folder) take
        /// precedence over built-in decks of the same name. Defaults to "svg".
        /// All cards of a deck are expected to share the same extension.
        /// </summary>
        public static string GetDeckExtension(IWebHostEnvironment env, string deck)
        {
            return GetDeckExtension(env, CustomDecksPath, deck);
        }

        public static string GetDeckExtension(IWebHostEnvironment env, string customDecksPath, string deck)
        {
            foreach (string path in DeckPaths(env, customDecksPath, deck))
            {
                var extensions = CardFileExtensions(path);
                if (extensions.Count > 0)
                {
                    return extensions
                        .GroupBy(e => e)
                        .OrderByDescending(g => g.Count())
                        .First()
                        .Key;
                }
            }
            return "svg";
        }

        private static IEnumerable<string> DeckPaths(IWebHostEnvironment env, string customDecksPath, string deck)
        {
            if (String.IsNullOrEmpty(deck))
            {
                yield break;
            }
            yield return Path.Combine(customDecksPath, deck);
            yield return Path.Combine(env.WebRootPath, "carddecks", deck);
        }

        private static List<string> CardFileExtensions(string path)
        {
            var extensions = new List<string>();
            if (String.IsNullOrEmpty(path) || !Directory.Exists(path))
            {
                return extensions;
            }
            foreach (string file in Directory.GetFiles(path))
            {
                Match match = CardFileRegex.Match(Path.GetFileName(file));
                if (match.Success)
                {
                    extensions.Add(match.Groups[3].Value.ToLowerInvariant());
                }
            }
            return extensions;
        }

        private static void AddDecksFromPath(string path, SortedSet<string> decks)
        {
            if (String.IsNullOrEmpty(path) || !Directory.Exists(path))
            {
                return;
            }
            foreach (string dir in Directory.GetDirectories(path))
            {
                // Only list folders that actually contain card files, so e.g. a
                // folder with raw scans is not offered as a playable deck.
                if (CardFileExtensions(dir).Count > 0)
                {
                    decks.Add(Path.GetFileName(dir));
                }
            }
        }
    }
}
