export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSFTPConnection } from "@/lib/sftp";
import { validatePath } from "@/lib/validatePath";

export async function DELETE(req: NextRequest) {
  try {
    const pathParam = req.nextUrl.searchParams.get("path");

    if (!pathParam) {
      return NextResponse.json({ error: "Path parameter is required" }, { status: 400 });
    }

    const path = validatePath(pathParam);
    const client = await getSFTPConnection();

    console.log("Deleting:", path);

    // Check if it's a directory or file
    const stat = await client.stat(path);
    if (stat.isDirectory) {
      await client.rmdir(path, true);
    } else {
      await client.delete(path);
    }

    return NextResponse.json({
      message: "Resource deleted successfully",
      path,
    });
  } catch (error: unknown) {
    console.error("Delete error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to delete resource";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}