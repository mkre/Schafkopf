"use strict";

const modalState = {};
modalState["#reconnectModal"] = false;

const stylesheet = document.styleSheets[1];
const cardOnTableCSSItemStyle = [...stylesheet.cssRules].find((r) => r.selectorText === ".card-on-table").style;
// Variables to store z-indices (-> CSS) of cards on table
var zIndexCardsCurrentTrick = [-5, -5, -5, -5];
var zIndexCardsLastTrick = [-5, -5, -5, -5];

try {
  setTheme(localStorage.getItem("theme"));
} catch { }

try {
  setCardsOnTableTheme(localStorage.getItem("cardsOnTableTheme"), true);
} catch { }

let connection;
connect();

// Name of the card deck of the current table, sent by the server (ReceiveCardDeck).
// Used to build the card image URLs. Defaults to the built-in "noto" deck.
let cardDeck = "noto";
// File extension of the card images of the current deck (e.g. "svg" or "png"),
// also sent by the server. All cards of a deck share the same extension.
let cardDeckExt = "svg";

function getCardImageUrl(cardName) {
  return `/carddecks/${cardDeck}/${cardName}.${cardDeckExt}`;
}

function populateCardDeckSelect() {
  const select = document.getElementById("cardDeckSelect");
  if (!select) {
    return;
  }
  const previousSelection = select.value;
  connection.invoke("GetCardDecks")
    .then((decks) => {
      select.innerHTML = "";
      for (const deck of decks) {
        const option = document.createElement("option");
        option.value = deck;
        option.textContent = deck;
        select.appendChild(option);
      }
      if (decks.includes(previousSelection)) {
        select.value = previousSelection;
      } else if (decks.includes("noto")) {
        select.value = "noto";
      }
    })
    .catch(function (err) {
      return console.error(err.toString());
    });
}

function showModal(modal) {
  modalState[modal] = true;
  $(modal).modal({ keyboard: false, backdrop: "static" });

  $(modal).on('hidden.bs.modal', function (e) {
    if (modalState[modal]) {
      $(modal).modal({ keyboard: false, backdrop: "static" });
    }
  })
}

function hideModal(modal) {
  modalState[modal] = false;
  $(modal).modal('hide');

  $(modal).on('shown.bs.modal', function (e) {
    if (!modalState[modal]) {
      $(modal).modal('hide');
    }
  })
}

function renderPlayerResponses(modalBodyId, headingText) {
  const modalBody = document.getElementById(modalBodyId);
  modalBody.innerHTML = "";
  modalBody.classList.add("d-none");
  const answers = document.createElement("ul");
  for (const position of ["left", "top", "right"]) {
    const playerName = document.getElementById(`player-${position}-name`).textContent.trim();
    const answer = document.getElementById(`player-${position}-info`).textContent.trim();
    if (answer) {
      const answerItem = document.createElement("li");
      answerItem.textContent = `${playerName}: ${answer}`;
      answers.appendChild(answerItem);
    }
  }
  if (answers.childElementCount > 0) {
    const heading = document.createElement("div");
    heading.textContent = headingText;
    modalBody.classList.remove("d-none");
    modalBody.appendChild(heading);
    modalBody.appendChild(answers);
  }
}

function tryReconnect() {
  var userId = localStorage.getItem("userId");
  var gameId = localStorage.getItem("gameId");
  if (userId && gameId) {
    connection
      .invoke("ReconnectPlayer", userId, gameId)
      .catch(function (err) {
        return console.error(err.toString());
      });
  } else {
    document.getElementById("startModalUserName").value = localStorage.getItem("userName");
    showModal('#usernameModal');
    $('#usernameModal').on('shown.bs.modal', function () {
      $('#startModalUserName').focus();
    })
  }
}

function connect() {
  connection = new signalR.HubConnectionBuilder()
    .withUrl("/schafkopfHub")
    .build();
  connection
    .start()
    .then(function () {
      init();
      try {
        if (window.TTS && typeof window.TTS.initializeTts === 'function') {
          window.TTS.initializeTts();
        }
      } catch (e) { console.error('TTS init error', e); }
      hideModal("#reconnectModal");
      document.getElementById("sendButton").disabled = false;
      if (!localStorage.getItem("gameId") || !localStorage.getItem("userId")) {
        // Clear any existing localStorage data for a fresh start
        localStorage.removeItem("gameId");
        localStorage.removeItem("userId");
        showModal('#gameIdModal');
        populateCardDeckSelect();
        $('#gameIdModal').on('shown.bs.modal', function () {
          $('#gameIdInput').focus();
        })
        return;
      }
      tryReconnect();
    })
    .catch(function (err) {
      showModal("#reconnectModal");
      return console.error(err.toString());
    });

  // Attach play-for-all button handler (uses SignalR to broadcast)
  document.addEventListener('DOMContentLoaded', function () {
    const playBtn = document.getElementById('ttsServerPlay');
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        const sel = document.getElementById('ttsServerSelect');
        if (sel && sel.value) {
          if (connection && typeof connection.invoke === 'function') {
            connection.invoke('BroadcastTtsFile', sel.value).catch(function (err) { console.error(err.toString()); });
          }
        }
      });
    }
  });
}

function setTheme(theme) {
  localStorage.setItem("theme", theme);
  // var button = document.getElementById("toggleThemeButton");
  var body = document.getElementsByTagName("body")[0];
  if (theme == "Dark") {
    // button.textContent = "Light";
    body.classList.add("bg-dark");
    body.classList.add("text-white");
    body.classList.remove("bg-white");
    body.classList.remove("text-dark");
  } else {
    // button.textContent = "Dark";
    body.classList.add("bg-white");
    body.classList.add("text-dark");
    body.classList.remove("bg-dark");
    body.classList.remove("text-white");
  }
}

function setCardsOnTableTheme(theme, forceSetting) {
  var currentTheme = "none";
  try {
    currentTheme = localStorage.getItem("cardsOnTableTheme");
  } catch { }

  if ((theme != currentTheme) || forceSetting) {
    localStorage.setItem("cardsOnTableTheme", theme);
    if (theme == "2dStraight") {
      cardOnTableCSSItemStyle.setProperty('--rotateCardBottom', '0deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardBottom', '27.5%');
      cardOnTableCSSItemStyle.setProperty('--rotateCardLeft', '90deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardLeft', '27.5%');
      cardOnTableCSSItemStyle.setProperty('--rotateCardTop', '180deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardTop', '27.5%');
      cardOnTableCSSItemStyle.setProperty('--rotateCardRight', '270deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardRight', '27.5%');
    } else {
      cardOnTableCSSItemStyle.setProperty('--rotateCardBottom', getRandomInt(-15, 15) + 'deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardBottom', getRandomInt(15, 225) / 10 + '%');
      cardOnTableCSSItemStyle.setProperty('--rotateCardLeft', getRandomInt(75, 105) + 'deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardLeft', getRandomInt(15, 225) / 10 + '%');
      cardOnTableCSSItemStyle.setProperty('--rotateCardTop', getRandomInt(165, 195) + 'deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardTop', getRandomInt(15, 225) / 10 + '%');
      cardOnTableCSSItemStyle.setProperty('--rotateCardRight', getRandomInt(255, 285) + 'deg');
      cardOnTableCSSItemStyle.setProperty('--translateCardRight', getRandomInt(15, 225) / 10 + '%');
    }
  }
}

function getRandomInt(min, max) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min) + min);
}

function getZIndexOfCardsOnTable() {
  return [
    parseInt(cardOnTableCSSItemStyle.getPropertyValue('--zIndexCardBottom')),
    parseInt(cardOnTableCSSItemStyle.getPropertyValue('--zIndexCardLeft')),
    parseInt(cardOnTableCSSItemStyle.getPropertyValue('--zIndexCardTop')),
    parseInt(cardOnTableCSSItemStyle.getPropertyValue('--zIndexCardRight'))
  ];
}

function setZIndexOfCardsOnTable(z_bottom, z_left, z_top, z_right) {
  cardOnTableCSSItemStyle.setProperty('--zIndexCardBottom',z_bottom);
  cardOnTableCSSItemStyle.setProperty('--zIndexCardLeft',z_left);
  cardOnTableCSSItemStyle.setProperty('--zIndexCardTop',z_top);
  cardOnTableCSSItemStyle.setProperty('--zIndexCardRight',z_right);
}

function init() {

  connection.onclose(() => {
    document.getElementById("game-info").textContent = "";
    document.getElementById("hand").innerHTML = "";
    document.getElementById("card-bottom").src = "/carddecks/blank.svg";
    document.getElementById("card-left").src = "/carddecks/blank.svg";
    document.getElementById("card-top").src = "/carddecks/blank.svg";
    document.getElementById("card-right").src = "/carddecks/blank.svg";
    const btn = document.getElementById("take-trick-btn");
    btn.classList.add("d-none");
    btn.classList.remove("btn-primary");
    btn.classList.remove("btn-secondary");
    document.getElementById("take-trick-btn-content").textContent = "";
    hideModal('#gameOverModal');
    hideModal('#gameIdModal');
    hideModal('#announceModal');
    hideModal('#knockModal');
    hideModal('#schwartenModal');
    hideModal('#announceGameTypeModal');
    hideModal('#gameColorModal');
    hideModal('#wantToPlayModal');
    hideModal('#wantToSpectateModal');
    hideModal('#allowSpectatorModal');
    hideModal('#usernameModal');
    if (!modalState["#reconnectModal"]) {
      const modalTitle = document.getElementById("reconnectModalTitle");
      const button = document.getElementById("reconnectButton");
      modalTitle.textContent = "Verbindung zum Server verloren!"
      button.textContent = "Erneut verbinden"
      showModal("#reconnectModal");
    }
  });

  connection.on("OfferBettel", function (isBettelEnabled) {
    var x = document.getElementById("announceBettelButton");
    if (isBettelEnabled === "True") {
      x.style.display = "block";
    } else {
      x.style.display = "none";
    }
  });

  connection.on("ReceiveChatMessage", function (user, message, voice) {
    var div = document.createElement("div");
    var userB = div.appendChild(document.createElement("b"));
    var msgSpan = div.appendChild(document.createElement("span"));
    userB.textContent = `${user}: `;
    msgSpan.textContent = message;
    document.getElementById("messagesList").appendChild(div);
    var messageList = document.getElementById("messagesList");
    messageList.scrollTop = messageList.scrollHeight;
    try {
      if (window.TTS && typeof window.TTS.handleIncomingChat === 'function') {
        window.TTS.handleIncomingChat(user, message, voice);
      }
    } catch (e) { console.error('TTS speak error', e); }
  });

  connection.on("ReceivePlayTtsFile", function (url) {
    try {
      if (window.TTS && typeof window.TTS.playServerTtsFile === 'function') {
        window.TTS.playServerTtsFile(url);
      }
    } catch (e) { console.error('TTS play error', e); }
  });

  connection.on("ReceiveSystemMessage", function (message) {
    if (message.startsWith("Error: ")) {
      document.getElementById("errorModalBody").textContent = message;
      $("#errorModal").modal();
    }

    var div = document.createElement("div");
    var userB = div.appendChild(document.createElement("b"));
    var msgSpan = div.appendChild(document.createElement("span"));
    userB.textContent = "System: ";
    msgSpan.textContent = message;
    document.getElementById("messagesList").appendChild(div);
    var messageList = document.getElementById("messagesList");
    messageList.scrollTop = messageList.scrollHeight;
  });

  connection.on("ReceiveError", function (message) {
    document.getElementById("errorModalBody").textContent = message;
    $("#errorModal").modal();
    
    clearPreSelectedCard();
  });

  connection.on("ReceiveInfo", function (message) {
    document.getElementById("infoModalBody").textContent = message;
    $("#infoModal").modal();
  });

  connection.on("ReconnectFailed", function () {
    localStorage.removeItem("gameId");
    localStorage.removeItem("userId");
    document.getElementById("gameIdInput").value = "";
    showModal('#gameIdModal');
    populateCardDeckSelect();
    $('#gameIdModal').on('shown.bs.modal', function () {
      $('#gameIdInput').focus();
    })
  });

  connection.on("ReceiveCardDeck", function (deck, ext) {
    cardDeck = deck;
    cardDeckExt = ext || "svg";
  });

  connection.on("GameOver", function (title, body) {
    document.getElementById("gameOverModalTitle").textContent = title;
    document.getElementById("gameOverModalBody").textContent = body;
    showModal('#gameOverModal');
  });

  connection.on("ClearRevealedCards", function () {
    const existingRevealedHands = document.querySelectorAll('.revealed-hand');
    existingRevealedHands.forEach(hand => hand.remove());
  });

  connection.on("AskAnnounce", function (message) {
    document.getElementById("announceModalTitle").textContent = "Magst du spielen?";
    renderPlayerResponses("announceModalBody", "Bisherige Antworten:");
    showModal('#announceModal');
  });

  connection.on("AskGameType", function (message) {
    renderPlayerResponses("announceGameTypeModalBody", "Bisherige Ansagen:");
    showModal('#announceGameTypeModal');
  });

  connection.on("AskColor", function (message) {
    showModal('#gameColorModal');
  });

  connection.on("OpenWantToKnockModal", function (message) {
    showModal('#knockModal');
  });

  connection.on("AskSchwarten", function () {
    showModal('#schwartenModal');
  });

  connection.on("CloseSchwartenModal", function () {
    hideModal('#schwartenModal');
  });

  connection.on("AskWantToPlay", function (players, startPlayer, proposal) {
    document.getElementById("wantToPlayModalBody").innerHTML = "";
    const playersDiv = document.createElement("div");
    playersDiv.textContent = `Spieler: ${players}`
    const startPlayerDiv = document.createElement("div");
    startPlayerDiv.textContent = `${startPlayer} kommt als nächstes raus.`
    const proposalDiv = document.createElement("div");
    proposalDiv.textContent = `Vorschlag: ${proposal}`
    document.getElementById("wantToPlayModalBody").appendChild(playersDiv);
    document.getElementById("wantToPlayModalBody").appendChild(startPlayerDiv);
    document.getElementById("wantToPlayModalBody").appendChild(proposalDiv);
    showModal('#wantToPlayModal');
  });

  connection.on("AskAnnounceHochzeit", function (message) {
    document.getElementById("announceModalBody").textContent = "";
    document.getElementById("announceModalBody").classList.add("d-none");
    document.getElementById("announceModalTitle").textContent = "Magst du eine Hochzeit anbieten?";
    showModal('#announceModal');
  });

  connection.on("AskWantToMarryPlayer", function (message) {
    document.getElementById("announceModalBody").textContent = "";
    document.getElementById("announceModalBody").classList.add("d-none");
    document.getElementById("announceModalTitle").textContent = `Magst du ${message} heiraten?`;
    showModal('#announceModal');
  });

  connection.on("ShowContraReSupButton", function (buttonText) {
    const btn = document.getElementById("contraReSupButton");
    btn.textContent = buttonText;
    btn.disabled = false;
    btn.classList.remove("d-none");
  });

  connection.on("HideContraReSupButton", function () {
    document.getElementById("contraReSupButton").classList.add("d-none");
  });

  connection.on("AskWantToSpectate", function (players) {
    document.getElementById("wantToSpectatePlayer1Button").textContent = players[0];
    document.getElementById("wantToSpectatePlayer2Button").textContent = players[1];
    document.getElementById("wantToSpectatePlayer3Button").textContent = players[2];
    document.getElementById("wantToSpectatePlayer4Button").textContent = players[3];
    showModal('#wantToSpectateModal');
  });

  connection.on("AskAllowSpectator", function (player) {
    document.getElementById("allowSpectatorModalTitle").textContent = `Erlaubst du ${player} bei dir zuzuschauen?`;
    showModal('#allowSpectatorModal');
  })

  connection.on("CloseGameOverModal", function () {
    hideModal('#gameOverModal');
  });

  connection.on("CloseAnnounceModal", function () {
    hideModal('#announceModal');
  });

  connection.on("CloseKnockModal", function () {
    hideModal('#knockModal');
  });

  connection.on("CloseAnnounceGameTypeModal", function () {
    hideModal('#announceGameTypeModal');
  });

  connection.on("CloseGameColorModal", function () {
    hideModal('#gameColorModal');
  });

  connection.on("CloseWantToPlayModal", function () {
    hideModal('#wantToPlayModal');
  });

  connection.on("CloseWantToSpectateModal", function () {
    hideModal('#wantToSpectateModal');
  });

  connection.on("CloseAllowSpectatorModal", function (player) {
    hideModal('#allowSpectatorModal');
  })

  connection.on("StoreUser", function (id, name) {
    localStorage.setItem("userId", id);
    localStorage.setItem("userName", name);
    hideModal('#usernameModal');
  });

  // Track pre-selected card
  let preSelectedCard = null;
  let preSelectedPlayPending = false;
  let gameState = "Idle";

  function clearPreSelectedCard() {
    if (preSelectedCard) {
      const card = document.getElementById(preSelectedCard);
      if (card) {
        card.style.border = "";
        card.style.borderRadius = "";
        card.style.boxShadow = "";
      }
    }
    preSelectedCard = null;
    preSelectedPlayPending = false;
  }

  function invokePlayCard(cardName) {
    preSelectedPlayPending = true;
    connection.invoke("PlayCard", cardName).catch(function (err) {
      preSelectedPlayPending = false;
      console.error(err.toString());
    });
  }

  connection.on("RevealPlayerCards", function(posName, cards, labelText) {
    if (posName !== 'top' && posName !== 'left' && posName !== 'right') {
      return;
    }
    // Remove any existing revealed cards for this position only
    document.querySelectorAll('.revealed-hand[data-position="' + posName + '"]').forEach(hand => hand.remove());

    const playerNameDiv = document.getElementById(`player-${posName}-name`);
    if (!playerNameDiv) {
      return;
    }
    const rect = playerNameDiv.getBoundingClientRect();

    const hand = document.createElement("div");
    hand.className = 'revealed-hand';
    hand.dataset.position = posName;
    // Render at document root with position: fixed and a z-index above the
    // modal backdrop (1040) and dialog (1050), so the cards stay visible and
    // reviewable while the game-over dialog is open. The player containers
    // create stacking contexts (z-index: 50) that would otherwise trap the
    // cards behind the modal.
    hand.style.position = "fixed";
    hand.style.zIndex = "2000";
    hand.style.textAlign = "center";
    if (posName === 'top') {
      hand.style.top = (rect.bottom + 8) + "px";
      hand.style.left = (rect.left + rect.width / 2) + "px";
      hand.style.transform = "translateX(-50%)";
    } else if (posName === 'left') {
      hand.style.left = (rect.right + 8) + "px";
      hand.style.top = (rect.top + rect.height / 2) + "px";
      hand.style.transform = "translateY(-50%)";
    } else {
      hand.style.left = (rect.left - 8) + "px";
      hand.style.top = (rect.top + rect.height / 2) + "px";
      hand.style.transform = "translate(-100%, -50%)";
    }

    // Create a label
    const label = document.createElement("div");
    label.textContent = labelText || "Bettel Brett";
    label.style = "color: orange; font-weight: bold; margin-bottom: 5px;";
    hand.appendChild(label);

    // Add cards in a vertical arrangement for left/right, horizontal for top
    const cardsContainer = document.createElement("div");
    cardsContainer.style = posName === 'top' ? "display: flex; gap: 5px;" : "display: flex; flex-direction: column; gap: 5px;";

    for (const card of cards) {
      const cardImg = document.createElement("img");
      // Convert Color enum (number) to string representation
      const colorMap = {
        100: "Schellen",
        200: "Herz",
        300: "Gras",
        400: "Eichel"
      };
      const colorStr = colorMap[card.color];
      cardImg.src = getCardImageUrl(`${colorStr}-${card.number}`);
      cardImg.style = "width: 60px;";
      cardsContainer.appendChild(cardImg);
    }
    hand.appendChild(cardsContainer);

    document.body.appendChild(hand);
  });

  connection.on("ReceiveHand", function (cards) {
    var hand = document.getElementById("hand");
    if (preSelectedCard && !cards.includes(preSelectedCard)) {
      clearPreSelectedCard();
    } else {
      preSelectedPlayPending = false;
    }
    hand.innerHTML = "";
    
    for (const cardName of cards) {
      var card = document.createElement("img");
      card.src = getCardImageUrl(cardName);
      card.style = "width: 12.5%;";
      card.id = cardName;
      
      // Add pre-selection style if this card was pre-selected
      if (cardName === preSelectedCard) {
        card.style.border = "3px solid orange";
        card.style.borderRadius = "5px";
        card.style.boxShadow = "0 0 5px rgba(255, 165, 0, 0.5)";
      }

      card.addEventListener("click", function (event) {
        const cardElement = event.currentTarget;
        const clickedCard = cardElement.id;
        if (preSelectedPlayPending) {
          event.preventDefault();
          return;
        }
        const isCardActionPhase = gameState === "Playing" || gameState === "HochzeitExchangeCards";
        const isMyTurn = isCardActionPhase && document.getElementById("player-bottom-name").classList.contains("active-player");
        
        // If it's not my turn, handle pre-selection
        if (!isMyTurn) {
          // Toggle pre-selection
          if (preSelectedCard === clickedCard) {
            // Unselect
            clearPreSelectedCard();
          } else {
            // Clear previous pre-selection if any
            clearPreSelectedCard();
            // Set new pre-selection
            preSelectedCard = clickedCard;
            cardElement.style.border = "3px solid orange";
            cardElement.style.borderRadius = "5px";
            cardElement.style.boxShadow = "0 0 5px rgba(255, 165, 0, 0.5)";
          }
        } else {
          // If it's my turn, play the card
          clearPreSelectedCard();
          invokePlayCard(clickedCard);
        }
        event.preventDefault();
      });
      hand.appendChild(card);
    }
  });

  connection.on("ReceivePlayers", function (players, infos, actionPlayer, currentGameState) {
    gameState = currentGameState;
    // Safety net: once the game is reset to Idle, no revealed cards may remain
    if (currentGameState === "Idle") {
      document.querySelectorAll('.revealed-hand').forEach(hand => hand.remove());
    }
    const playersPositions = new Array("player-bottom", "player-left", "player-top", "player-right");
    for (let i = 0; i < 4; i++) {
      const player = document.getElementById(playersPositions[i] + "-name");
      const info = document.getElementById(playersPositions[i] + "-info");
      player.textContent = players[i];
      info.textContent = infos[i]
      if (i == actionPlayer) {
        player.classList.add("active-player");
      } else {
        player.classList.remove("active-player");
      }
    }
    if (gameState === "Playing" && actionPlayer === 0 && preSelectedCard && !preSelectedPlayPending) {
      invokePlayCard(preSelectedCard);
    }
  });

  connection.on("ReceiveGameInfo", function (message) {
    const info = document.getElementById("game-info");
    if (info.textContent == "" && message != "") {
      info.textContent = message;
    } else {
      info.textContent += "\r\n" + message;
    }
    requestAnimationFrame(() => {
      info.scrollTop = info.scrollHeight;
    });
  });

  connection.on("ReceiveTrick", function (cards) {
    zIndexCardsCurrentTrick = getZIndexOfCardsOnTable();
    // Update z-indices (-> CSS) of cards on table if <4 cards are on table: increment based on z-index of predessor card (if existent)
    if (!(cards[0] != "" && cards[1] != "" && cards[2] != "" && cards[3] != "")) {
      var zIndexCardBottom = cards[3] != "" ? zIndexCardsCurrentTrick[3]+1 : -5;
      var zIndexCardLeft= cards[0] != "" ? zIndexCardsCurrentTrick[0]+1 : -5;
      var zIndexCardTop = cards[1] != "" ? zIndexCardsCurrentTrick[1]+1 : -5;
      var zIndexCardRight = cards[2] != "" ? zIndexCardsCurrentTrick[2]+1 : -5;
      setZIndexOfCardsOnTable(zIndexCardBottom, zIndexCardLeft, zIndexCardTop, zIndexCardRight);
      zIndexCardsCurrentTrick = [zIndexCardBottom, zIndexCardLeft, zIndexCardTop, zIndexCardRight];
    }
    // Store z-indices for "see last trick button"
    else
    {
      zIndexCardsLastTrick = zIndexCardsCurrentTrick;
    }
    document.getElementById("card-bottom").src = cards[0] != "" ? getCardImageUrl(cards[0]) : "/carddecks/blank.svg";
    document.getElementById("card-left").src = cards[1] != "" ? getCardImageUrl(cards[1]) : "/carddecks/blank.svg";
    document.getElementById("card-top").src = cards[2] != "" ? getCardImageUrl(cards[2]) : "/carddecks/blank.svg";
    document.getElementById("card-right").src = cards[3] != "" ? getCardImageUrl(cards[3]) : "/carddecks/blank.svg";
  });

  connection.on("ReceiveLastTrickButton", function (buttonState) {
    switch (buttonState) {
      case "disabled":
        document.getElementById("toggleLastTrickButton").classList.add("d-none");
        break;
      case "show":
        document.getElementById("toggleLastTrickButton").classList.remove("d-none");
        document.getElementById("toggleLastTrickButton").textContent = "Letzten Stich zeigen";
        break;
      case "hide":
        document.getElementById("toggleLastTrickButton").classList.remove("d-none");
        document.getElementById("toggleLastTrickButton").textContent = "Letzten Stich verstecken";
        break;
    }
  });

  connection.on("ReceiveTakeTrickButton", function (buttonState, winner) {
    const btn = document.getElementById("take-trick-btn");
    const content = document.getElementById("take-trick-btn-content");
    btn.classList.remove("d-none");
    btn.classList.remove("btn-primary");
    btn.classList.remove("btn-secondary");
    switch (buttonState) {
      case "hidden":
        content.textContent = "";
        btn.classList.add("d-none");
        // Random rotation and translation for next trick
        if (localStorage.getItem("cardsOnTableTheme") == "2dRealistic") {
          cardOnTableCSSItemStyle.setProperty('--rotateCardBottom', getRandomInt(-15, 15) + 'deg');
          cardOnTableCSSItemStyle.setProperty('--translateCardBottom', getRandomInt(15, 225) / 10 + '%');
          cardOnTableCSSItemStyle.setProperty('--rotateCardLeft', getRandomInt(75, 105) + 'deg');
          cardOnTableCSSItemStyle.setProperty('--translateCardLeft', getRandomInt(15, 225) / 10 + '%');
          cardOnTableCSSItemStyle.setProperty('--rotateCardTop', getRandomInt(165, 195) + 'deg');
          cardOnTableCSSItemStyle.setProperty('--translateCardTop', getRandomInt(15, 225) / 10 + '%');
          cardOnTableCSSItemStyle.setProperty('--rotateCardRight', getRandomInt(255, 285) + 'deg');
          cardOnTableCSSItemStyle.setProperty('--translateCardRight', getRandomInt(15, 225) / 10 + '%');
        }
        break;
      case "won":
        content.textContent = "Stich nehmen!";
        btn.classList.add("btn-primary");
        break;
      case "lost":
        content.textContent = `${winner} hat den Stich gewonnen.`;
        btn.classList.add("btn-secondary");
        break;
    }
  });

  connection.on("ReceiveKicked", function (user) {
    const modalTitle = document.getElementById("reconnectModalTitle");
    const button = document.getElementById("reconnectButton");
    modalTitle.textContent = `${user} hat dich rausgeworfen!`;
    button.textContent = "Erneut beitreten"
    showModal("#reconnectModal");
    connection.stop();
  });

  connection.on("ReceivePlayersList", function (players, isPlaying) {
    const playersSpan = document.getElementById("players");
    playersSpan.innerHTML = "";
    for (let i = 0; i < players.length; i++) {
      const player = document.createElement(isPlaying[i] ? "u" : "span");
      player.textContent = players[i];
      playersSpan.appendChild(player);
      if (i < players.length - 1) {
        playersSpan.innerHTML += ", ";
      }
    }
  });
}


document
  .getElementById("sendButton")
  .addEventListener("click", function (event) {
    event.preventDefault();
    var message = document.getElementById("messageInput").value;
    var voiceSel = document.getElementById('ttsVoiceSelect');
    var selectedVoice = voiceSel ? voiceSel.value : '';
    if (message.trim() === "") {
      return;
    }
    connection.invoke("SendChatMessage", message, selectedVoice).catch(function (err) {
      return console.error(err.toString());
    });
    document.getElementById("messageInput").value = "";
  });

document
  .getElementById("wantToPlayButton")
  .addEventListener("click", function (event) {
    connection.invoke("PlayerWantsToPlay").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("wantToPauseButton")
  .addEventListener("click", function (event) {
    connection.invoke("PlayerWantsToPause").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceNoButton")
  .addEventListener("click", function (event) {
    connection.invoke("Announce", false).catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("knockYesButton")
  .addEventListener("click", function (event) {
    connection.invoke("Knock", true).catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("knockNoButton")
  .addEventListener("click", function (event) {
    connection.invoke("Knock", false).catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("schwartenYesButton")
  .addEventListener("click", function (event) {
    hideModal('#schwartenModal');
    connection.invoke("Schwarten", true).catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("schwartenNoButton")
  .addEventListener("click", function (event) {
    hideModal('#schwartenModal');
    connection.invoke("Schwarten", false).catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceYesButton")
  .addEventListener("click", function (event) {
    connection.invoke("Announce", true).catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceSauspielButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Sauspiel").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceGeierButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Geier").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceWenzButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Wenz").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceBettelButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Bettel").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceBettelBrettButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "BettelBrett").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceSoloButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Solo").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceGeierToutButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Geier-Tout").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceWenzToutButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Wenz-Tout").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("announceSoloToutButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameType", "Solo-Tout").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("eichelButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameColor", "Eichel").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("grasButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameColor", "Gras").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("herzButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameColor", "Herz").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("schellenButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceGameColor", "Schellen").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("contraReSupButton")
  .addEventListener("click", function (event) {
    connection.invoke("AnnounceContraReSup").catch(function (err) {
      return console.error(err.toString());
    });
    event.preventDefault();
  });

document
  .getElementById("startButton")
  .addEventListener("click", function (event) {
    event.preventDefault();
    var userName = document.getElementById("startModalUserName").value;
    if (userName === "") {
      return;
    }

    document.getElementById("startModalUserName").value = "";
    connection
      .invoke("AddPlayer", userName, localStorage.getItem("gameId"))
      .catch(function (err) {
        return console.error(err.toString());
      });
  });

document
  .getElementById("restartButton")
  .addEventListener("click", function (event) {
    connection
      .invoke("ResetGame").catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("wantToSpectatePlayer1Button")
  .addEventListener("click", function (event) {
    connection
      .invoke("PlayerWantsToSpectate", 0).catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("wantToSpectatePlayer2Button")
  .addEventListener("click", function (event) {
    connection
      .invoke("PlayerWantsToSpectate", 1).catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("wantToSpectatePlayer3Button")
  .addEventListener("click", function (event) {
    connection
      .invoke("PlayerWantsToSpectate", 2).catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("wantToSpectatePlayer4Button")
  .addEventListener("click", function (event) {
    connection
      .invoke("PlayerWantsToSpectate", 3).catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("doNotAllowSpectatorButton")
  .addEventListener("click", function (event) {
    connection
      .invoke("AllowSpectator", false).catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("allowSpectatorButton")
  .addEventListener("click", function (event) {
    connection
      .invoke("AllowSpectator", true).catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("gameIdSubmitButton")
  .addEventListener("click", function (event) {
    event.preventDefault();
    const gameId = document.getElementById("gameIdInput").value;
    const createNewTable = document.getElementById("newTableCheck").checked;
    localStorage.removeItem("gameId");
    localStorage.removeItem("userId");

    connection.invoke("GameExists", gameId)
      .then((exists) => {
        if (createNewTable && exists) {
          document.getElementById("errorModalBody").textContent = "Tisch existiert bereits!";
          $("#errorModal").modal();
          return;
        }
        if (!createNewTable && !exists) {
          document.getElementById("errorModalBody").textContent = "Tisch existiert nicht!";
          $("#errorModal").modal();
          return;
        }

        if (createNewTable) {
          connection.invoke("CreateGame",
            gameId,
            document.getElementById("kurzesBlattRadio").checked,
            document.getElementById("bettelEnabledCheck").checked,
            document.getElementById("hochzeitEnabledCheck").checked,
            document.getElementById("klopfenEnabledCheck").checked,
            document.getElementById("cardDeckSelect").value)
            .then((created) => {
              if (!created) {
                return;
              }
              localStorage.setItem("gameId", gameId);
              hideModal('#gameIdModal');
              tryReconnect();
            })
            .catch(function (err) {
              return console.error(err.toString());
            });
        } else {
          localStorage.setItem("gameId", gameId);
          hideModal('#gameIdModal');
          tryReconnect();
        }
      })
      .catch(function (err) {
        return console.error(err.toString());
      });
  });

document
  .getElementById("reconnectButton")
  .addEventListener("click", function (event) {
    connect();
    event.preventDefault();
  });

document
  .getElementById("changeTableButton")
  .addEventListener("click", function (event) {
    event.preventDefault();
    if (!window.confirm("Möchtest du den aktuellen Tisch verlassen und einen anderen Tisch erstellen oder betreten?")) {
      return;
    }

    const resetTableSession = function () {
      localStorage.removeItem("gameId");
      localStorage.removeItem("userId");
      window.location.reload();
    };
    connection.stop()
      .then(resetTableSession)
      .catch(function (err) {
        return console.error(err.toString());
      });
  });

document
  .getElementById("toggleLastTrickButton")
  .addEventListener("click", function (event) {
    if (document.getElementById("toggleLastTrickButton").textContent.trim() == "Letzten Stich verstecken") {
      setZIndexOfCardsOnTable(zIndexCardsCurrentTrick[0], zIndexCardsCurrentTrick[1], zIndexCardsCurrentTrick[2], zIndexCardsCurrentTrick[3]);
      connection
        .invoke("ShowLastTrick", false).catch(function (err) {
          return console.error(err.toString());
        });
    } else if (document.getElementById("toggleLastTrickButton").textContent.trim() == "Letzten Stich zeigen") {
      setZIndexOfCardsOnTable(zIndexCardsLastTrick[0], zIndexCardsLastTrick[1], zIndexCardsLastTrick[2], zIndexCardsLastTrick[3]);
      connection
        .invoke("ShowLastTrick", true).catch(function (err) {
          return console.error(err.toString());
        });
    }
    event.preventDefault();
  });

document
  .getElementById("take-trick-btn")
  .addEventListener("click", function (event) {
    connection
      .invoke("TakeTrick").catch(function (err) {
        return console.error(err.toString());
      });
    event.preventDefault();
  });

document
  .getElementById("toggleUserSettingsButton")
  .addEventListener("click", function (event) {
    // Update Radio Buttons
    if (localStorage.getItem("theme") == "Dark") {
      document.getElementById("themeOptionLight").checked = false;
      document.getElementById("themeOptionDark").checked = true;
    } else {
      document.getElementById("themeOptionDark").checked = false;
      document.getElementById("themeOptionLight").checked = true;
    }
    if (localStorage.getItem("cardsOnTableTheme") == "2dStraight") {
      document.getElementById("cardsOnTableOption2dRealistic").checked = false;
      document.getElementById("cardsOnTableOptionStraight").checked = true;
    } else {
      document.getElementById("cardsOnTableOptionStraight").checked = false;
      document.getElementById("cardsOnTableOption2dRealistic").checked = true;
    }

    showModal('#userSettingsModal');
    event.preventDefault();
  });

document
  .getElementById("userSettingsSubmitButton")
  .addEventListener("click", function (event) {
    hideModal('#userSettingsModal');
    if (document.getElementById("themeOptionDark").checked) {
      setTheme("Dark");
    } else {
      setTheme("Light");
    }
    if (document.getElementById("cardsOnTableOptionStraight").checked) {
      setCardsOnTableTheme("2dStraight", false);
    } else {
      setCardsOnTableTheme("2dRealistic", false);
    }
    event.preventDefault();
  });

document
  .getElementById("player-bottom-name")
  .addEventListener("click", function (event) {
    document.getElementById("startModalUserName").value = localStorage.getItem("userName");
    showModal('#usernameModal');
    $('#usernameModal').on('shown.bs.modal', function () {
      $('#startModalUserName').focus();
    })
    event.preventDefault();
  });

  function showNewTableOptions(checkbox) {
    // TODO: Take precautions that no duplicate games are created
    var ckName = document.getElementsByName("newTableOption");
    var checked = document.getElementById(checkbox.id);

    if (checked.checked) {
      for (var i=0; i < ckName.length; i++) {
        ckName[i].disabled = false;
      } 
    } else {
      for (var i=0; i < ckName.length; i++) {
        ckName[i].disabled = true;
      } 
    }    
}