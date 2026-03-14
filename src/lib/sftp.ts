import Client from "ssh2-sftp-client";

let sftpClient: Client | null = null;

export async function getSFTPConnection() {
  if (sftpClient) {
    // Check if connection is still alive
    try {
      await sftpClient.list("/");
      return sftpClient;
    } catch (e) {
      console.log("SFTP connection lost, reconnecting...");
      sftpClient = null;
    }
  }

  const sftp = new Client();

  await sftp.connect({
    host: process.env.SFTP_HOST,
    port: Number(process.env.SFTP_PORT) || 22,
    username: process.env.SFTP_USER,
    password: process.env.SFTP_PASSWORD,
  });

  sftpClient = sftp;

  // Handle graceful shutdown
  process.on("SIGINT", async () => {
    if (sftpClient) {
      await sftpClient.end();
      process.exit(0);
    }
  });

  process.on("SIGTERM", async () => {
    if (sftpClient) {
      await sftpClient.end();
      process.exit(0);
    }
  });

  return sftp;
}