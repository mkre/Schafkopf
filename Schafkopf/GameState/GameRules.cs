namespace Schafkopf.GameState
{
    public class GameRules
    {
        public bool isHochzeitEnabled = false;
        public bool isBettelEnabled = true;
        public bool isShortHand = true;
        public bool isKlopfenEnabled = true;
        public int contraMustBeSaidBeforeTrickCard = 2;
        public string cardDeck = Models.CardDeckProvider.DefaultCardDeck;
        public string cardDeckExtension = "svg";
   }
}