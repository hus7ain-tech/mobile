import { io } from "socket.io-client";

// IMPORTANT: Replace with your server's local IP address if running on a physical device
const SOCKET_URL = "http://localhost:4000";

const socket = io(SOCKET_URL, {
  autoConnect: false, // Don't connect automatically
});

export default socket;
