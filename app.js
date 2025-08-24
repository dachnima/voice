const peersContainer = document.getElementById("peersContainer");
const audios = document.getElementById("audios");

let ws;
let peers = {};
let localStream = null;
let myId = null;

async function init() {
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  ws = new WebSocket("ws://localhost:3001");

  ws.onmessage = async (event) => {
    const msg = JSON.parse(event.data);

    if (msg.type === "peers") {
      msg.peers.forEach(peerId => createPeer(peerId, true));
    }

    if (msg.type === "new-peer") {
      createPeer(msg.id, false);
    }

    if (msg.type === "signal") {
      peers[msg.from]?.signal(msg.data);
    }

    if (msg.type === "peer-left") {
      removePeer(msg.id);
    }
  };
}

function joinRoom(roomName) {
  ws.send(JSON.stringify({ type: "join", room: roomName }));
}

function createPeer(id, initiator) {
  const peer = new SimplePeer({ initiator, trickle: false, stream: localStream });

  peer.on("signal", data => {
    ws.send(JSON.stringify({ type: "signal", target: id, data }));
  });

  peer.on("stream", stream => {
    addPeerAudio(id, stream);
  });

  peers[id] = peer;
}

function addPeerAudio(id, stream) {
  const audio = document.createElement("audio");
  audio.srcObject = stream;
  audio.autoplay = true;
  audio.controls = true;
  audios.appendChild(audio);

  const peerDiv = document.createElement("div");
  peerDiv.className = "peer";
  peerDiv.id = `peer-${id}`;
  peerDiv.textContent = id.substring(0,4);
  peersContainer.appendChild(peerDiv);
}

function removePeer(id) {
  const el = document.getElementById(`peer-${id}`);
  if (el) el.remove();
  delete peers[id];
}

// برای اتصال اولیه
init();

// دکمه‌ها از index.html این توابع رو صدا میزنن
window.joinRoom = joinRoom;
