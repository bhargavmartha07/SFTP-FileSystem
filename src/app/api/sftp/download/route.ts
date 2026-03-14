export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSFTPConnection } from "@/lib/sftp";
import { validatePath } from "@/lib/validatePath";

export async function GET(req: NextRequest): Promise<Response> {
  try {
    const pathParam = req.nextUrl.searchParams.get("path");

    if (!pathParam) {
      return new Response("Path parameter is required", { status: 400 });
    }

    const path = validatePath(pathParam);
    const sftp = await getSFTPConnection();

    const stat = await sftp.stat(path);
    const fileName = path.split("/").pop();

    console.log(`Streaming download: ${path} (${stat.size} bytes)`);

    // Use raw sftp for direct streaming control
    const rawSftp = (sftp as any).sftp;
    if (!rawSftp) {
      return new Response("SFTP subsystem not available", { status: 500 });
    }

    const sftpStream = rawSftp.createReadStream(path);

    // Handle client abort
    req.signal.onabort = () => {
      console.log("Client aborted download, destroying SFTP stream");
      sftpStream.destroy();
    };

    sftpStream.on("error", (err: Error) => {
      console.error("SFTP ReadStream error:", err);
    });

    sftpStream.on("close", () => {
      console.log(`SFTP stream closed for ${path}`);
    });

    return new Response(sftpStream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": stat.size.toString(),
      },
    });
  } catch (error: unknown) {
    console.error("Download error:", error);
    const errorMessage = error instanceof Error ? error.message : "Download failed";
    return new Response(errorMessage, { status: 500 });
  }
}