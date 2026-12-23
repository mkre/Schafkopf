using Xunit;
using Schafkopf.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.FileProviders;
using System;
using System.IO;

namespace Schafkopf.UnitTests
{
    public class CardDeckProviderTest : IDisposable
    {
        private readonly string _root;
        private readonly string _webRoot;
        private readonly string _customRoot;
        private readonly IWebHostEnvironment _env;

        public CardDeckProviderTest()
        {
            _root = Path.Combine(Path.GetTempPath(), "carddeckprovider-test-" + Guid.NewGuid().ToString("N"));
            _webRoot = Path.Combine(_root, "wwwroot");
            _customRoot = Path.Combine(_root, "custom");
            Directory.CreateDirectory(Path.Combine(_webRoot, "carddecks"));
            Directory.CreateDirectory(_customRoot);
            _env = new TestWebHostEnvironment { WebRootPath = _webRoot };
        }

        public void Dispose()
        {
            if (Directory.Exists(_root))
            {
                Directory.Delete(_root, true);
            }
        }

        private string CreateDeck(string decksParentPath, string deck, params string[] fileNames)
        {
            string dir = Path.Combine(decksParentPath, deck);
            Directory.CreateDirectory(dir);
            foreach (string fileName in fileNames)
            {
                File.WriteAllText(Path.Combine(dir, fileName), "x");
            }
            return dir;
        }

        private string WebRootDecks => Path.Combine(_webRoot, "carddecks");

        [Fact]
        public void ListsBuiltInAndCustomDecks()
        {
            CreateDeck(WebRootDecks, "noto", "Herz-11.svg", "Eichel-4.svg");
            CreateDeck(_customRoot, "mydeck", "Herz-11.png", "Eichel-4.png");

            var decks = CardDeckProvider.GetAvailableDecks(_env, _customRoot);

            Assert.Contains("noto", decks);
            Assert.Contains("mydeck", decks);
        }

        [Fact]
        public void IgnoresFoldersWithoutValidCardFiles()
        {
            // A folder with raw scans (arbitrary file names) is not a playable deck.
            CreateDeck(WebRootDecks, "scans", "IMG_20230408_0001.tif", "notes.txt");
            CreateDeck(_customRoot, "empty");
            CreateDeck(WebRootDecks, "noto", "Herz-11.svg");

            var decks = CardDeckProvider.GetAvailableDecks(_env, _customRoot);

            Assert.DoesNotContain("scans", decks);
            Assert.DoesNotContain("empty", decks);
            Assert.Contains("noto", decks);
        }

        [Fact]
        public void DetectsDeckExtension()
        {
            CreateDeck(WebRootDecks, "noto", "Herz-11.svg", "Eichel-4.svg");
            CreateDeck(_customRoot, "mydeck", "Herz-11.png", "Eichel-4.png", "Gras-7.png");

            Assert.Equal("svg", CardDeckProvider.GetDeckExtension(_env, _customRoot, "noto"));
            Assert.Equal("png", CardDeckProvider.GetDeckExtension(_env, _customRoot, "mydeck"));
        }

        [Fact]
        public void CustomDeckExtensionOverridesBuiltInOfSameName()
        {
            CreateDeck(WebRootDecks, "noto", "Herz-11.svg");
            CreateDeck(_customRoot, "noto", "Herz-11.png");

            Assert.Equal("png", CardDeckProvider.GetDeckExtension(_env, _customRoot, "noto"));
        }

        [Fact]
        public void UnknownDeckDefaultsToSvg()
        {
            Assert.Equal("svg", CardDeckProvider.GetDeckExtension(_env, _customRoot, "does-not-exist"));
        }

        private class TestWebHostEnvironment : IWebHostEnvironment
        {
            public string EnvironmentName { get; set; } = "Development";
            public string ApplicationName { get; set; } = "Schafkopf.Tests";
            public string ContentRootPath { get; set; } = "";
            public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
            public string WebRootPath { get; set; } = "";
            public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        }
    }
}
