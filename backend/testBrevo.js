import { testBrevoConnection } from "./services/mail.service.js";

const isConnected = await testBrevoConnection();

if (!isConnected) {
  process.exitCode = 1;
}