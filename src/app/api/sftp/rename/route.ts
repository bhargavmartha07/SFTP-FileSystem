export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSFTPConnection } from "@/lib/sftp";
import { validatePath } from "@/lib/validatePath";

export async function PATCH(req: NextRequest) {

  let client: any;

  try {

    const { fromPath, toPath } = await req.json();

    if (!fromPath || !toPath) {
      return NextResponse.json(
        { error: "fromPath and toPath are required" },
        { status: 400 }
      );
    }

    const source = validatePath(fromPath);
    const destination = validatePath(toPath);

    client = await getSFTPConnection();

    console.log("Renaming:", source, "→", destination);

    await client.rename(source, destination);

    await client.end();

    return NextResponse.json({
      message: "Resource renamed successfully",
      fromPath: source,
      toPath: destination
    });

  } catch (error) {

    console.error("Rename error:", error);

    if (client) {
      await client.end();
    }

    return NextResponse.json(
      { error: "Failed to rename resource" },
      { status: 500 }
    );

  }

}