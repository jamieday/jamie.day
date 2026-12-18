import type { Server, Socket } from 'socket.io';
import { SocketEvent, Drawing, FloatingMsg, Login, CommandEntered, Logout, Init } from './src/scripts/shared/socket-payloads';

class User {
  constructor(public id: string, public username: string) {}
}

export default class SocketHandler {
  io: Server;

  loggedInUsers: { [index: string] : User | undefined } = {};

  private getUserById(socketId: string) {
    return this.loggedInUsers[socketId];
  }

  constructor(io: Server) {
    this.io = io;
  }
  get totalOnline() {
    return Object.keys(this.loggedInUsers).length;
  }
  registerListeners() {
    this.io.sockets.on(SocketEvent.Connection, this.onConnection.bind(this));
  }
  registerListenersForUser(socket: Socket) {
    socket.on(SocketEvent.Disconnect, this.onDisconnect(socket).bind(this));
    socket.on(SocketEvent.Login, this.onLogin(socket).bind(this));
    socket.on(SocketEvent.Logout, this.onLogout(socket).bind(this));
    socket.on(SocketEvent.Drawing, this.onDraw(socket));
    socket.on(SocketEvent.CommandEntered, this.onCommandEntered(socket));
  }
  onConnection(socket: Socket) {
    this.registerListenersForUser(socket);
    console.log(`A user has connected: ${socket.id}`);

    socket.emit(SocketEvent.Init, new Init.Payload(this.totalOnline));
  }
  onDisconnect(socket: Socket) {
    return () => {
      const user = this.getUserById(socket.id);
      if (user) {
        this.onLogout(socket)();
      }
      console.log(`A user has disconnected: ${socket.id}${user ? ` (${user.username})` : ''}`);
    }
  }
  onLogin(socket: Socket) {
    return (data: Login.EmitPayload) => {
      const newUser = new User(socket.id, data.username);
      this.loggedInUsers[newUser.id] = newUser;
      console.log(`A user has logged in: ${newUser.id} (${newUser.username})`);
      
      this.io.sockets.emit(SocketEvent.Login, new Login.EventPayload(newUser.username, this.totalOnline));
    }
  }
  onLogout(socket: Socket) {
    return () => {
      const user = this.getUserById(socket.id);
      if (typeof user === 'undefined') {
        return;
      }
      delete this.loggedInUsers[user.id];
      console.log(`A user has logged out: ${socket.id} (${user.username})`);
      
      this.io.sockets.emit(SocketEvent.Logout, new Logout.EventPayload(user.username, this.totalOnline));
    }
  }
  onDraw(socket: Socket) {
    return (data: Drawing.Payload) => {
      if (Drawing.Payload.isWithinBounds(data)) {
        socket.broadcast.emit(SocketEvent.Drawing, data);
      }
    }
  }
  onCommandEntered(socket: Socket) {
    return (data: CommandEntered.Payload) => {
      if (data.command.trim().length > 0) {
        this.io.sockets.emit(SocketEvent.FloatingMsg, FloatingMsg.Payload.Generate(data.command));
        socket.broadcast.emit(SocketEvent.CommandEntered, data);
      }
    }
  }
}