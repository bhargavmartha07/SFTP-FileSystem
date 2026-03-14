export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSFTPConnection } from "@/lib/sftp";
import { validatePath } from "@/lib/validatePath";
import { FileInfo } from "ssh2-sftp-client";

export async function GET(req: NextRequest) {
  let sftp;

  try {
    const pathParam = req.nextUrl.searchParams.get("path") || "/upload";
    const path = validatePath(pathParam);

    sftp = await getSFTPConnection();

    console.log("Listing directory:", path);

    const list = await sftp.list(path);

    const formatted = list.map((item: FileInfo) => ({
      name: item.name,
      type: item.type, // Contains 'd', '-', 'l' from ssh2-sftp-client
      size: item.size,
      modifyTime: item.modifyTime * 1000,
      rights: {
        user: item.rights?.user || "rwx",
        group: item.rights?.group || "r-x",
        other: item.rights?.other || "r-x",
      },
    }));

    return NextResponse.json(formatted);
  } catch (error: unknown) {
    console.error("List error:", error);

    const errorMessage = error instanceof Error ? error.message : "Failed to list directory";
    const status = errorMessage === "Invalid path" || errorMessage === "Path traversal detected" ? 400 : 500;
    return NextResponse.json({ error: errorMessage }, { status });
  }
}