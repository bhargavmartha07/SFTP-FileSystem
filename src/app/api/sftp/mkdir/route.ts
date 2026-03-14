export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSFTPConnection } from "@/lib/sftp";
import { validatePath } from "@/lib/validatePath";

export async function POST(req: NextRequest) {
  try {
    const { path } = await req.json();

    if (!path) {
      return NextResponse.json({ error: "Path is required" }, { status: 400 });
    }

    const targetPath = validatePath(path);
    const client = await getSFTPConnection();

    console.log("Creating directory:", targetPath);

    await client.mkdir(targetPath, true);

    return NextResponse.json({
      message: "Directory created successfully",
      path: targetPath,
    });
  } catch (error: unknown) {
    console.error("Mkdir error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to create directory";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
